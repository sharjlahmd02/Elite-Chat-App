const express = require('express');
const pushController = require('../controllers/pushController');
const auth = require('../middleware/auth');
const checkStatus = require('../middleware/checkStatus');

const router = express.Router();

// Public key can be fetched pre-login-check is unnecessary here since the
// subscribe flow only runs after login anyway, but we still require auth
// so random clients can't enumerate this endpoint.
router.use(auth, checkStatus);

router.get('/vapid-public-key', pushController.getPublicKey);
router.post('/subscribe', pushController.subscribe);
router.post('/unsubscribe', pushController.unsubscribe);

module.exports = router;
