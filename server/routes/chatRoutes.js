const express = require('express');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const chatController = require('../controllers/chatController');
const uploadController = require('../controllers/uploadController');
const auth = require('../middleware/auth');
const checkStatus = require('../middleware/checkStatus');

const router = express.Router();

// All chat routes require an authenticated AND approved user.
router.use(auth, checkStatus);

router.get('/users', chatController.listApprovedUsers);
router.get('/conversations', chatController.listConversations);
router.post('/conversations/start', chatController.startConversation);
router.get('/conversations/:id/messages', chatController.getMessages);
router.post('/conversations/:id/messages', chatController.sendMessageFallback);

// --- Image upload (local disk storage; see config/cloudinary.js for CDN option) ---
const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_AUDIO_MIME = [
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp4',
  'audio/wav',
  'audio/x-wav',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB, per spec 3.5 (applied to voice notes too)

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => {
    const unique = crypto.randomBytes(16).toString('hex');
    cb(null, `${Date.now()}-${unique}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const uploadImage = multer({
  storage: diskStorage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME.includes(file.mimetype)) {
      return cb(new Error('Unsupported image type. Allowed: jpg, png, webp, gif'));
    }
    cb(null, true);
  },
});

const uploadAudio = multer({
  storage: diskStorage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_AUDIO_MIME.includes(file.mimetype)) {
      return cb(new Error('Unsupported audio type for voice message'));
    }
    cb(null, true);
  },
});

router.post('/upload/image', uploadImage.single('image'), uploadController.uploadImage);
router.post('/upload/audio', uploadAudio.single('audio'), uploadController.uploadAudio);

module.exports = router;
