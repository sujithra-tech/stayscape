const express = require('express');
const reviewController = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const {
  validate,
  reviewCreateRules,
  mongoIdParam,
} = require('../validators');

const router = express.Router();

router.get(
  '/property/:propertyId',
  mongoIdParam('propertyId'),
  validate,
  reviewController.getPropertyReviews
);

router.get(
  '/eligible/:propertyId',
  protect,
  mongoIdParam('propertyId'),
  validate,
  reviewController.getEligibleBookingsForProperty
);

router.post('/', protect, reviewCreateRules, validate, reviewController.createReview);
router.delete('/:id', protect, mongoIdParam('id'), validate, reviewController.deleteReview);

module.exports = router;
