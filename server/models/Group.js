const mongoose = require('mongoose');
const { getGroupInitials, GROUP_COLOR } = require('../utils/avatar');

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    avatarInitials: { type: String },
    avatarColor: { type: String, default: GROUP_COLOR },
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  },
  { timestamps: true }
);

groupSchema.pre('save', function (next) {
  if (this.isModified('name')) {
    this.avatarInitials = getGroupInitials(this.name);
  }
  next();
});

module.exports = mongoose.model('Group', groupSchema);
