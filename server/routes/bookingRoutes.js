const express = require('express');
const bookingController = require('../controllers/bookingController');
const { protect } = require('../middleware/auth');
const {
  validate,
  bookingCreateRules,
  mongoIdParam,
} = require('../validators');

const router = express.Router();

router.get(
  '/availability/:propertyId',
  mongoIdParam('propertyId'),
  validate,
  bookingController.getPropertyAvailability
);

router.get('/my', protect, bookingController.getMyBookings);
router.get('/:id', protect, mongoIdParam('id'), validate, bookingController.getBookingById);
router.post('/', protect, bookingCreateRules, validate, bookingController.createBooking);
router.patch('/:id/cancel', protect, mongoIdParam('id'), validate, bookingController.cancelBooking);

module.exports = router;
