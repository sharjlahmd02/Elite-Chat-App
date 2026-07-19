const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

exports.signup = async (req, res) => {
  try {
    const { fullName, username, password } = req.body;

    const existing = await User.findOne({ username: username.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'Username is already taken' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName,
      username: username.toLowerCase(),
      passwordHash,
      status: 'pending',
      role: 'user',
    });

    return res.status(201).json({
      message: 'Account created. Awaiting admin approval.',
      user: user.toSafeJSON(),
    });
  } catch (err) {
    console.error('[signup]', err);
    return res.status(500).json({ message: 'Server error during signup' });
  }
};

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    if (user.status === 'pending') {
      return res.status(403).json({ message: 'Awaiting admin approval', status: 'pending' });
    }
    if (user.status === 'rejected') {
      return res
        .status(403)
        .json({ message: 'Your account request was rejected', status: 'rejected' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({
        message: 'Your account has been temporarily blocked by the admin',
        status: 'blocked',
      });
    }

    const token = signToken(user);
    return res.json({ token, user: user.toSafeJSON() });
  } catch (err) {
    console.error('[login]', err);
    return res.status(500).json({ message: 'Server error during login' });
  }
};

exports.me = async (req, res) => {
  return res.json({ user: req.user.toSafeJSON() });
};

exports.logout = async (req, res) => {
  // Stateless JWT — logout is handled client-side by discarding the token.
  // Socket disconnect (which flips isOnline/lastSeen) happens via the
  // socket 'disconnect' event, not here.
  return res.json({ message: 'Logged out' });
};
