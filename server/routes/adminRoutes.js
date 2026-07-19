const express = require('express');
const { body } = require('express-validator');
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/isAdmin');
const validate = require('../middleware/validate');

const router = express.Router();

// All routes here require a valid, admin-role user.
router.use(auth, isAdmin);

router.get('/users/pending', adminController.getPendingUsers);
router.get('/users', adminController.getAllUsers);
router.patch('/users/:id/approve', adminController.approveUser);
router.patch('/users/:id/reject', adminController.rejectUser);
router.patch('/users/:id/block', adminController.blockUser);
router.patch('/users/:id/unblock', adminController.unblockUser);

router.post(
  '/groups',
  [
    body('name').trim().notEmpty().withMessage('Group name is required').isLength({ max: 60 }),
    body('memberIds').isArray({ min: 1 }).withMessage('Select at least one member'),
  ],
  validate,
  adminController.createGroup
);
router.get('/groups', adminController.listGroups);

module.exports = router;
