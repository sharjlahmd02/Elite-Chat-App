const mongoose = require('mongoose');
const { getInitials, getAvatarColor } = require('../utils/avatar');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 60 },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9_]{3,20}$/,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'blocked'],
      default: 'pending',
    },
    avatarInitials: { type: String },
    avatarColor: { type: String },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },

    // Web Push subscriptions — one per browser/device the user has enabled
    // notifications on (spec: push notifications while logged in / installed as PWA).
    pushSubscriptions: [
      {
        endpoint: { type: String, required: true },
        keys: {
          p256dh: { type: String, required: true },
          auth: { type: String, required: true },
        },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Derive avatar fields automatically whenever fullName/username change.
userSchema.pre('save', function (next) {
  if (this.isModified('fullName')) {
    this.avatarInitials = getInitials(this.fullName);
  }
  if (this.isModified('username')) {
    this.avatarColor = getAvatarColor(this.username);
  }
  next();
});

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    fullName: this.fullName,
    username: this.username,
    role: this.role,
    status: this.status,
    avatarInitials: this.avatarInitials,
    avatarColor: this.avatarColor,
    isOnline: this.isOnline,
    lastSeen: this.lastSeen,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
