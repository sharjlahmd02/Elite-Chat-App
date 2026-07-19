// One-off helper: prints a fresh VAPID key pair to paste into your .env.
// Run with: npm run generate:vapid
const webpush = require('web-push');

const keys = webpush.generateVAPIDKeys();

console.log('\nAdd these to your server/.env:\n');
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
console.log('\nThe client fetches the public key automatically via GET /api/push/vapid-public-key —');
console.log('no client-side env var needed.\n');
