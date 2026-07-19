const User = require('../models/User');
const Group = require('../models/Group');

// Socket.io instance is attached to the app in server.js so controllers
// can emit events (e.g. force-disconnecting a blocked user).
function getIO(req) {
  return req.app.get('io');
}

exports.getPendingUsers = async (req, res) => {
  const users = await User.find({ status: 'pending' }).sort({ createdAt: 1 });
  res.json({ users: users.map((u) => u.toSafeJSON()) });
};

exports.getAllUsers = async (req, res) => {
  const users = await User.find({ role: 'user' }).sort({ createdAt: -1 });
  res.json({ users: users.map((u) => u.toSafeJSON()) });
};

exports.approveUser = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status: 'approved' },
    { new: true }
  );
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: user.toSafeJSON() });
};

exports.rejectUser = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status: 'rejected' },
    { new: true }
  );
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: user.toSafeJSON() });
};

exports.blockUser = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status: 'blocked' },
    { new: true }
  );
  if (!user) return res.status(404).json({ message: 'User not found' });

  // Force-disconnect any active session immediately, per spec 3.2 / 3.8.
  const io = getIO(req);
  if (io) {
    io.to(`user:${user._id}`).emit('user:blocked');
    const sockets = await io.in(`user:${user._id}`).fetchSockets();
    sockets.forEach((s) => s.disconnect(true));
  }

  res.json({ user: user.toSafeJSON() });
};

exports.unblockUser = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { status: 'approved' },
    { new: true }
  );
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: user.toSafeJSON() });
};

exports.createGroup = async (req, res) => {
  const { name, memberIds } = req.body;

  if (!name || !Array.isArray(memberIds) || memberIds.length === 0) {
    return res.status(400).json({ message: 'name and memberIds[] are required' });
  }

  const members = await User.find({
    _id: { $in: memberIds },
    status: 'approved',
  });

  if (members.length === 0) {
    return res.status(400).json({ message: 'No valid approved members selected' });
  }

  const group = await Group.create({
    name,
    members: members.map((m) => m._id),
    createdBy: req.user._id,
  });

  const io = getIO(req);
  if (io) {
    members.forEach((m) => io.to(`user:${m._id}`).emit('group:created', { groupId: group._id }));
  }

  res.status(201).json({ group });
};

exports.listGroups = async (req, res) => {
  const groups = await Group.find()
    .populate('members', 'fullName username avatarInitials avatarColor')
    .sort({ createdAt: -1 });
  res.json({ groups });
};
