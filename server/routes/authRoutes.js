const express = require('express');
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

router.post('/register', registerRules, validate, authController.register);
router.post('/login', loginRules, validate, authController.login);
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
