// Creates (or resets) the seeded admin account, per spec 3.2:
// "recommend a seeded admin created via a setup script, not public signup."
//
// Usage: npm run seed:admin
// Reads SEED_ADMIN_FULLNAME / SEED_ADMIN_USERNAME / SEED_ADMIN_PASSWORD from .env

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

async function run() {
  const fullName = process.env.SEED_ADMIN_FULLNAME || 'Admin User';
  const username = (process.env.SEED_ADMIN_USERNAME || 'admin').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || 'changeme123';

  if (password === 'changeme123') {
    console.warn(
      '[seed:admin] WARNING: using default password. Set SEED_ADMIN_PASSWORD in .env before running in production.'
    );
  }

  await mongoose.connect(process.env.MONGO_URI);

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await User.findOneAndUpdate(
    { username },
    {
      fullName,
      username,
      passwordHash,
      role: 'admin',
      status: 'approved',
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(`[seed:admin] Admin account ready: username="${admin.username}"`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed:admin] Failed:', err);
  process.exit(1);
});
