const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// Always load backend/.env regardless of current working directory
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');

const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const seedAdmin = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  const name = (process.env.ADMIN_NAME || 'JobTrack Admin').trim();

  if (!email || !password) {
    console.error(
      'Missing ADMIN_EMAIL or ADMIN_PASSWORD in backend/.env. Aborting admin seed.'
    );
    console.error(
      'Open backend/.env, set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars), then re-run: npm run seed:admin'
    );
    process.exit(1);
  }

  if (!validateEmail(email)) {
    console.error('ADMIN_EMAIL in backend/.env is not a valid email address.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectDB();

  // Check if an account with ADMIN_EMAIL already exists (idempotent — prevents duplicates)
  const existingByEmail = await User.findOne({ email }).select('+password');
  if (existingByEmail) {
    const alreadyAdmin = existingByEmail.role === 'admin';
    existingByEmail.role = 'admin';
    existingByEmail.accountStatus = 'active';
    if (!existingByEmail.name) {
      existingByEmail.name = name;
    }

    // Update password only when explicitly requested via --reset-password
    // so repeated runs never unexpectedly rotate an active admin password.
    const shouldResetPassword = process.argv.includes('--reset-password');
    if (shouldResetPassword) {
      existingByEmail.password = password; // hashed automatically by User pre-save hook
    }

    await existingByEmail.save();
    console.log(
      alreadyAdmin
        ? `Admin account (${email}) already exists — verified active${
            shouldResetPassword ? ' and password updated' : ''
          }. No duplicate created.`
        : `Existing account (${email}) promoted to admin and set active.`
    );
    await mongoose.disconnect();
    process.exit(0);
  }

  // Warn if a different admin already exists, but still allow creating ADMIN_EMAIL if unique
  const otherAdminCount = await User.countDocuments({ role: 'admin' });
  if (otherAdminCount > 0) {
    console.log(
      `Note: ${otherAdminCount} admin account(s) already exist. Creating configured admin (${email}).`
    );
  }

  // User.create triggers bcrypt pre-save hashing in backend/models/User.js
  await User.create({
    name,
    email,
    password,
    role: 'admin',
    accountStatus: 'active',
  });

  console.log(`Initial admin account created successfully for ${email}.`);
  await mongoose.disconnect();
  process.exit(0);
};

seedAdmin().catch(async (error) => {
  console.error('Admin seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
