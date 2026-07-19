const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation' },
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group' },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['text', 'image', 'voice'], required: true },
    text: { type: String, maxlength: 4000 },
    imageUrl: { type: String },
    audioUrl: { type: String },
    audioDuration: { type: Number }, // seconds, for voice messages
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Edit support (text messages only, WhatsApp-style)
    edited: { type: Boolean, default: false },
    editedAt: { type: Date },

    // Delete support, WhatsApp-style:
    // - deletedForEveryone: content is stripped, everyone sees a placeholder
    // - deletedFor: per-user "delete for me" — hidden only for those users
    deletedForEveryone: { type: Boolean, default: false },
    deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

// Exactly one of conversation/group must be set.
messageSchema.pre('validate', function (next) {
  const hasConversation = Boolean(this.conversation);
  const hasGroup = Boolean(this.group);
  if (hasConversation === hasGroup) {
    return next(
      new Error('Message must belong to exactly one of conversation or group')
    );
  }
  if (this.deletedForEveryone) return next();

  if (this.type === 'text' && !this.text) {
    return next(new Error('Text messages require a text field'));
  }
  if (this.type === 'image' && !this.imageUrl) {
    return next(new Error('Image messages require an imageUrl field'));
  }
  if (this.type === 'voice' && !this.audioUrl) {
    return next(new Error('Voice messages require an audioUrl field'));
  }
  next();
});

messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ group: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);
