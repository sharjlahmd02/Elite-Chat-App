const User = require('../models/User');
const { isConfigured } = require('../config/webpush');

// GET /api/push/vapid-public-key
exports.getPublicKey = (req, res) => {
  if (!isConfigured) {
    return res.status(503).json({ message: 'Push notifications are not configured on this server' });
  }
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY });
};

// POST /api/push/subscribe — save (or refresh) this device's push subscription
exports.subscribe = async (req, res) => {
  const { endpoint, keys } = req.body?.subscription || req.body || {};

  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    return res.status(400).json({ message: 'A valid push subscription is required' });
  }

  await User.updateOne(
    { _id: req.user._id },
    { $pull: { pushSubscriptions: { endpoint } } }
  );
  await User.updateOne(
    { _id: req.user._id },
    { $push: { pushSubscriptions: { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } } } }
  );

  res.json({ ok: true });
};

// POST /api/push/unsubscribe — remove this device's push subscription (e.g. on logout)
exports.unsubscribe = async (req, res) => {
  const { endpoint } = req.body || {};
  if (!endpoint) return res.status(400).json({ message: 'endpoint is required' });

  await User.updateOne(
    { _id: req.user._id },
    { $pull: { pushSubscriptions: { endpoint } } }
  );

  res.json({ ok: true });
};
