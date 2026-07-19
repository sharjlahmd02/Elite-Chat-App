const express = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Too many attempts, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post(
  '/signup',
  authLimiter,
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required').isLength({ max: 60 }),
    body('username')
      .trim()
      .toLowerCase()
      .matches(/^[a-z0-9_]{3,20}$/)
      .withMessage('Username must be 3-20 chars: lowercase letters, numbers, underscore'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ],
  validate,
  authController.signup
);

router.post(
  '/login',
  authLimiter,
  [
    body('username').trim().notEmpty(),
    body('password').notEmpty(),
  ],
  validate,
  authController.login
);

router.get('/me', auth, authController.me);
router.post('/logout', auth, authController.logout);

module.exports = router;
