const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Group = require('../models/Group');
const Message = require('../models/Message');
const { notifyMessagePush } = require('../utils/sendPush');

/**
 * Wires up all Socket.io behavior: auth handshake, presence, and
 * message send/receive. Rooms are keyed by `user:<id>` so we can target
 * a specific user across all of their open tabs/devices without a global
 * broadcast (spec 3.6 / 5.5).
 */
function initSockets(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('No token provided'));

      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.id).select('-passwordHash');

      if (!user) return next(new Error('User not found'));
      if (user.status !== 'approved') return next(new Error('Account not approved'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = String(socket.user._id);
    socket.join(`user:${userId}`);

    await User.findByIdAndUpdate(userId, { isOnline: true });
    broadcastPresence(io, userId, true, new Date());

    socket.on('message:send', async (payload, ack) => {
      try {
        const { conversationId, groupId, type, text, imageUrl, audioUrl, audioDuration } =
          payload || {};

        if (!conversationId && !groupId) {
          return ack?.({ ok: false, error: 'conversationId or groupId is required' });
        }
        if (type === 'text' && !text?.trim()) {
          return ack?.({ ok: false, error: 'text is required for text messages' });
        }
        if (type === 'image' && !imageUrl) {
          return ack?.({ ok: false, error: 'imageUrl is required for image messages' });
        }
        if (type === 'voice' && !audioUrl) {
          return ack?.({ ok: false, error: 'audioUrl is required for voice messages' });
        }

        const messageDoc = { sender: userId, type };
        if (type === 'text') messageDoc.text = text.trim();
        if (type === 'image') messageDoc.imageUrl = imageUrl;
        if (type === 'voice') {
          messageDoc.audioUrl = audioUrl;
          if (audioDuration) messageDoc.audioDuration = audioDuration;
        }

        let recipients = [];
        let threadName = null;

        if (groupId) {
          const group = await Group.findById(groupId);
          if (!group || !group.members.some((m) => String(m) === userId)) {
            return ack?.({ ok: false, error: 'Not a member of this group' });
          }
          messageDoc.group = groupId;
          recipients = group.members.map(String);
          threadName = group.name;
        } else {
          const conversation = await Conversation.findById(conversationId);
          if (
            !conversation ||
            !conversation.participants.some((p) => String(p) === userId)
          ) {
            return ack?.({ ok: false, error: 'Not a participant in this conversation' });
          }
          messageDoc.conversation = conversationId;
          recipients = conversation.participants.map(String);
        }

        const message = await Message.create(messageDoc);

        if (groupId) {
          await Group.findByIdAndUpdate(groupId, { lastMessage: message._id });
        } else {
          await Conversation.findByIdAndUpdate(conversationId, { lastMessage: message._id });
        }

        const populated = await message.populate(
          'sender',
          'fullName username avatarInitials avatarColor'
        );

        recipients.forEach((rid) => io.to(`user:${rid}`).emit('message:receive', populated));

        notifyMessagePush(populated, recipients, userId, groupId ? threadName : null);

        ack?.({ ok: true, message: populated });
      } catch (err) {
        console.error('[socket:message:send]', err);
        ack?.({ ok: false, error: 'Failed to send message' });
      }
    });

    socket.on('conversation:read', async ({ conversationId, groupId }, ack) => {
      try {
        if (!conversationId && !groupId) {
          return ack?.({ ok: false, error: 'conversationId or groupId is required' });
        }
        const filter = groupId ? { group: groupId } : { conversation: conversationId };
        await Message.updateMany(
          { ...filter, sender: { $ne: userId }, readBy: { $ne: userId } },
          { $addToSet: { readBy: userId } }
        );
        ack?.({ ok: true });
      } catch (err) {
        console.error('[socket:conversation:read]', err);
        ack?.({ ok: false, error: 'Failed to mark conversation as read' });
      }
    });

    socket.on('message:edit', async ({ messageId, text }, ack) => {
      try {
        if (!messageId || !text?.trim()) {
          return ack?.({ ok: false, error: 'messageId and text are required' });
        }

        const message = await Message.findById(messageId);
        if (!message) return ack?.({ ok: false, error: 'Message not found' });
        if (String(message.sender) !== userId) {
          return ack?.({ ok: false, error: 'You can only edit your own messages' });
        }
        if (message.type !== 'text') {
          return ack?.({ ok: false, error: 'Only text messages can be edited' });
        }
        if (message.deletedForEveryone) {
          return ack?.({ ok: false, error: 'Cannot edit a deleted message' });
        }

        message.text = text.trim();
        message.edited = true;
        message.editedAt = new Date();
        await message.save();

        const populated = await message.populate(
          'sender',
          'fullName username avatarInitials avatarColor'
        );

        const recipients = await getRecipients(message);
        recipients.forEach((rid) => io.to(`user:${rid}`).emit('message:edited', populated));

        ack?.({ ok: true, message: populated });
      } catch (err) {
        console.error('[socket:message:edit]', err);
        ack?.({ ok: false, error: 'Failed to edit message' });
      }
    });

    socket.on('message:delete', async ({ messageId, mode }, ack) => {
      try {
        if (!messageId || !['me', 'everyone'].includes(mode)) {
          return ack?.({ ok: false, error: 'messageId and a valid mode are required' });
        }

        const message = await Message.findById(messageId);
        if (!message) return ack?.({ ok: false, error: 'Message not found' });

        if (mode === 'everyone') {
          if (String(message.sender) !== userId) {
            return ack?.({ ok: false, error: 'You can only delete your own messages for everyone' });
          }
          message.deletedForEveryone = true;
          message.text = undefined;
          message.imageUrl = undefined;
          message.audioUrl = undefined;
          await message.save();

          const recipients = await getRecipients(message);
          recipients.forEach((rid) =>
            io.to(`user:${rid}`).emit('message:deleted', { messageId, mode: 'everyone' })
          );
        } else {
          // "Delete for me" — hide only for the requesting user, sync across
          // their own open tabs/devices via their user room.
          if (!message.deletedFor.some((id) => String(id) === userId)) {
            message.deletedFor.push(userId);
            await message.save();
          }
          io.to(`user:${userId}`).emit('message:deleted', { messageId, mode: 'me' });
        }

        ack?.({ ok: true });
      } catch (err) {
        console.error('[socket:message:delete]', err);
        ack?.({ ok: false, error: 'Failed to delete message' });
      }
    });

    socket.on('typing:start', ({ conversationId, groupId }) => {
      const room = groupId ? `group:${groupId}` : `conv:${conversationId}`;
      socket.to(room).emit('typing:start', { userId, conversationId, groupId });
    });

    socket.on('typing:stop', ({ conversationId, groupId }) => {
      const room = groupId ? `group:${groupId}` : `conv:${conversationId}`;
      socket.to(room).emit('typing:stop', { userId, conversationId, groupId });
    });

    socket.on('disconnect', async () => {
      // Only flip to offline if this was the user's last active socket
      // (they may have multiple tabs/devices open).
      const remaining = await io.in(`user:${userId}`).fetchSockets();
      if (remaining.length === 0) {
        const lastSeen = new Date();
        await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
        broadcastPresence(io, userId, false, lastSeen);
      }
    });
  });
}

/** Resolve the set of user IDs who should receive updates for a message. */
async function getRecipients(message) {
  if (message.group) {
    const group = await Group.findById(message.group);
    return group ? group.members.map(String) : [];
  }
  const conversation = await Conversation.findById(message.conversation);
  return conversation ? conversation.participants.map(String) : [];
}

function broadcastPresence(io, userId, isOnline, lastSeen) {
  // Simple global broadcast, acceptable for v1 per spec 3.6.
  io.emit('presence:update', { userId, isOnline, lastSeen });
}

module.exports = initSockets;
