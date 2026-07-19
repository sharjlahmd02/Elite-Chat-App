const User = require('../models/User');
const Group = require('../models/Group');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { notifyMessagePush } = require('../utils/sendPush');

const USER_PUBLIC_FIELDS = 'fullName username avatarInitials avatarColor isOnline lastSeen status';

// GET /api/users — all approved users (for "New Chat" contacts picker)
exports.listApprovedUsers = async (req, res) => {
  const users = await User.find({
    status: 'approved',
    _id: { $ne: req.user._id },
  }).select(USER_PUBLIC_FIELDS);
  res.json({ users });
};

// GET /api/conversations — merged list of DMs + groups, sorted by recent activity
exports.listConversations = async (req, res) => {
  const userId = req.user._id;

  const conversations = await Conversation.find({ participants: userId })
    .populate('participants', USER_PUBLIC_FIELDS)
    .populate({
      path: 'lastMessage',
      select: 'text type sender createdAt deletedForEveryone',
    })
    .lean();

  const groups = await Group.find({ members: userId })
    .populate('members', USER_PUBLIC_FIELDS)
    .populate({
      path: 'lastMessage',
      select: 'text type sender createdAt deletedForEveryone',
    })
    .lean();

  // Unread = messages in this thread not sent by me, not yet in my readBy,
  // and not "deleted for me". Computed per-thread rather than loading full
  // history — cheap at this scale (small per-user chat/group counts).
  const countUnread = (filter) =>
    Message.countDocuments({
      ...filter,
      sender: { $ne: userId },
      readBy: { $ne: userId },
      deletedFor: { $ne: userId },
    });

  const dmItems = await Promise.all(
    conversations.map(async (c) => {
      const other = c.participants.find((p) => String(p._id) !== String(userId));
      const unreadCount = await countUnread({ conversation: c._id });
      return {
        kind: 'dm',
        id: c._id,
        title: other?.fullName || 'Unknown user',
        avatarInitials: other?.avatarInitials,
        avatarColor: other?.avatarColor,
        isOnline: other?.isOnline,
        lastSeen: other?.lastSeen,
        otherUserId: other?._id,
        lastMessage: c.lastMessage || null,
        unreadCount,
        updatedAt: c.updatedAt,
      };
    })
  );

  const groupItems = await Promise.all(
    groups.map(async (g) => {
      const unreadCount = await countUnread({ group: g._id });
      return {
        kind: 'group',
        id: g._id,
        title: g.name,
        avatarInitials: g.avatarInitials,
        avatarColor: g.avatarColor,
        memberCount: g.members.length,
        lastMessage: g.lastMessage || null,
        unreadCount,
        updatedAt: g.updatedAt,
      };
    })
  );

  const merged = [...dmItems, ...groupItems].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  );

  res.json({ conversations: merged });
};

// POST /api/conversations/start — get-or-create a DM conversation with another user
exports.startConversation = async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ message: 'userId is required' });

  const otherUser = await User.findOne({ _id: userId, status: 'approved' });
  if (!otherUser) return res.status(404).json({ message: 'User not found or not approved' });

  let conversation = await Conversation.findOne({
    participants: { $all: [req.user._id, userId], $size: 2 },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.user._id, userId],
    });
  }

  res.json({ conversation });
};

// GET /api/conversations/:id/messages?page=&type=dm|group
exports.getMessages = async (req, res) => {
  const { id } = req.params;
  const type = req.query.type === 'group' ? 'group' : 'dm';
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const PAGE_SIZE = 30;

  const filter = type === 'group' ? { group: id } : { conversation: id };

  // Authorization: ensure requester is a participant/member.
  if (type === 'group') {
    const group = await Group.findById(id);
    if (!group || !group.members.some((m) => String(m) === String(req.user._id))) {
      return res.status(403).json({ message: 'Not a member of this group' });
    }
  } else {
    const conversation = await Conversation.findById(id);
    if (
      !conversation ||
      !conversation.participants.some((p) => String(p) === String(req.user._id))
    ) {
      return res.status(403).json({ message: 'Not a participant in this conversation' });
    }
  }

  // Exclude messages this user has "deleted for me" — per-user, WhatsApp-style.
  filter.deletedFor = { $ne: req.user._id };

  const messages = await Message.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .populate('sender', 'fullName username avatarInitials avatarColor')
    .lean();

  res.json({ messages: messages.reverse(), page, pageSize: PAGE_SIZE });
};

// POST /api/conversations/:id/messages — REST fallback for sending text messages
exports.sendMessageFallback = async (req, res) => {
  const { id } = req.params;
  const { type = 'dm', text } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ message: 'text is required' });
  }

  const messageDoc = {
    sender: req.user._id,
    type: 'text',
    text: text.trim(),
  };

  if (type === 'group') {
    const group = await Group.findById(id);
    if (!group || !group.members.some((m) => String(m) === String(req.user._id))) {
      return res.status(403).json({ message: 'Not a member of this group' });
    }
    messageDoc.group = id;
  } else {
    const conversation = await Conversation.findById(id);
    if (
      !conversation ||
      !conversation.participants.some((p) => String(p) === String(req.user._id))
    ) {
      return res.status(403).json({ message: 'Not a participant in this conversation' });
    }
    messageDoc.conversation = id;
  }

  const message = await Message.create(messageDoc);

  if (type === 'group') {
    await Group.findByIdAndUpdate(id, { lastMessage: message._id });
  } else {
    await Conversation.findByIdAndUpdate(id, { lastMessage: message._id });
  }

  const populated = await message.populate('sender', 'fullName username avatarInitials avatarColor');

  // Also broadcast over socket so other tabs/participants get it live.
  const io = req.app.get('io');
  let recipients = [];
  let threadName = null;

  if (type === 'group') {
    const group = await Group.findById(id);
    recipients = group.members.map(String);
    threadName = group.name;
    if (io) group.members.forEach((m) => io.to(`user:${m}`).emit('message:receive', populated));
  } else {
    const conversation = await Conversation.findById(id);
    recipients = conversation.participants.map(String);
    if (io)
      conversation.participants.forEach((p) =>
        io.to(`user:${p}`).emit('message:receive', populated)
      );
  }

  notifyMessagePush(populated, recipients, req.user._id, threadName);

  res.status(201).json({ message: populated });
};
