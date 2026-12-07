const express = require('express');
const { body } = require('express-validator');
const hostController = require('../controllers/hostController');
const { protect, authorize } = require('../middleware/auth');
const { validate, mongoIdParam } = require('../validators');

const router = express.Router();

router.use(protect, authorize('host', 'admin'));

router.get('/dashboard', hostController.getHostDashboard);
router.patch(
  '/bookings/:id/status',
  mongoIdParam('id'),
  body('status')
    .isIn(['confirmed', 'completed', 'cancelled'])
    .withMessage('Status must be confirmed, completed, or cancelled'),
  validate,
  hostController.updateHostBookingStatus
);

module.exports = router;
