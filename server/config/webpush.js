const webpush = require('web-push');

const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;

const isConfigured = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);

if (isConfigured) {
  webpush.setVapidDetails(
    VAPID_SUBJECT || 'mailto:admin@example.com',
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY
  );
} else {
  // Push notifications are optional — the rest of the app must keep working
  // even if the admin hasn't run `npm run generate:vapid` yet.
  console.warn(
    '[webpush] VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY not set — push notifications are disabled. ' +
      'Run `npm run generate:vapid` in /server and add the keys to your .env.'
  );
}

module.exports = { webpush, isConfigured };
