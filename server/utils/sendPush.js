const User = require('../models/User');
const { webpush, isConfigured } = require('../config/webpush');

/**
 * Sends a push notification to every subscribed device of the given users.
 * Silently no-ops if VAPID isn't configured, so the rest of the app never
 * depends on this being set up.
 *
 * @param {string[]} userIds - recipients (already excluding the sender)
 * @param {object} payload - { title, body, icon, tag, data }
 */
async function sendPushToUsers(userIds, payload) {
  if (!isConfigured || !userIds?.length) return;

  const users = await User.find({
    _id: { $in: userIds },
    'pushSubscriptions.0': { $exists: true },
  }).select('pushSubscriptions');

  const notificationPayload = JSON.stringify(payload);

  await Promise.all(
    users.flatMap((user) =>
      user.pushSubscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: sub.keys },
            notificationPayload
          );
        } catch (err) {
          // 404/410 = subscription expired or the user revoked permission —
          // clean it up so we stop wasting sends on it.
          if (err.statusCode === 404 || err.statusCode === 410) {
            await User.updateOne(
              { _id: user._id },
              { $pull: { pushSubscriptions: { endpoint: sub.endpoint } } }
            );
          } else {
            console.error('[webpush] send failed:', err.message);
          }
        }
      })
    )
  );
}

/** Builds a short, safe preview string for a message, regardless of type. */
function previewForMessage(message) {
  if (message.type === 'image') return '📷 Photo';
  if (message.type === 'voice') return '🎤 Voice message';
  const text = message.text || '';
  return text.length > 120 ? `${text.slice(0, 117)}...` : text;
}

/**
 * High-level entry point used by both the socket and REST message-send
 * paths: builds a WhatsApp-style notification (sender/group name as title,
 * message preview as body) and pushes it to every recipient except the
 * sender. Never throws — a push failure should never break message sending.
 *
 * @param {object} message - populated message doc (sender.fullName etc.)
 * @param {string[]} recipientIds - all thread members, sender included
 * @param {string} senderId
 * @param {string|null} groupName - set for group messages, null for DMs
 */
async function notifyMessagePush(message, recipientIds, senderId, groupName) {
  try {
    const targets = recipientIds.map(String).filter((id) => id !== String(senderId));
    if (!targets.length) return;

    const senderName = message.sender?.fullName || 'Someone';
    const preview = previewForMessage(message);
    const threadId = groupName ? String(message.group) : String(message.conversation);

    await sendPushToUsers(targets, {
      title: groupName ? groupName : senderName,
      body: groupName ? `${senderName}: ${preview}` : preview,
      icon: '/logo.svg',
      badge: '/logo.svg',
      tag: `thread-${threadId}`, // collapses stacked notifications from the same thread
      data: {
        url: groupName ? `/chat?group=${threadId}` : `/chat?conversation=${threadId}`,
      },
    });
  } catch (err) {
    console.error('[webpush] notifyMessagePush failed:', err.message);
  }
}

module.exports = { sendPushToUsers, previewForMessage, notifyMessagePush };
