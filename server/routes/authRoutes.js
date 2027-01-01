const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const {
  validate,
  registerRules,
  loginRules,
  updateProfileRules,
  mongoIdParam,
} = require('../validators');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 200 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

router.post('/register', authLimiter, registerRules, validate, authController.register);
router.post('/login', authLimiter, loginRules, validate, authController.login);
router.get('/me', protect, authController.getMe);
router.patch('/profile', protect, updateProfileRules, validate, authController.updateProfile);
router.post('/become-host', protect, authController.becomeHost);
router.get('/wishlist', protect, authController.getWishlist);
router.post(
  '/wishlist/:propertyId',
  protect,
  mongoIdParam('propertyId'),
  validate,
  authController.toggleWishlist
);

module.exports = router;
