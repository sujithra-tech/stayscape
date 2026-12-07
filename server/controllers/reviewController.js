const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.getPropertyReviews = asyncHandler(async (req, res, next) => {
  const { propertyId } = req.params;
  const exists = await Property.exists({ _id: propertyId });
  if (!exists) {
    return next(new AppError('Property not found.', 404));
  }

  const [reviews, summary] = await Promise.all([
    Review.find({ property: propertyId })
      .populate('author', 'name avatar createdAt')
      .sort({ createdAt: -1 }),
    Review.aggregate([
      { $match: { property: new mongoose.Types.ObjectId(propertyId) } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          average: { $avg: '$rating' },
          cleanliness: { $avg: '$subRatings.cleanliness' },
          accuracy: { $avg: '$subRatings.accuracy' },
          communication: { $avg: '$subRatings.communication' },
          location: { $avg: '$subRatings.location' },
          checkIn: { $avg: '$subRatings.checkIn' },
          value: { $avg: '$subRatings.value' },
        },
      },
    ]),
  ]);

  const stats = summary[0]
    ? {
        count: summary[0].count,
        average: Math.round(summary[0].average * 100) / 100,
        subRatings: {
          cleanliness: Math.round((summary[0].cleanliness || 0) * 10) / 10,
          accuracy: Math.round((summary[0].accuracy || 0) * 10) / 10,
          communication: Math.round((summary[0].communication || 0) * 10) / 10,
          location: Math.round((summary[0].location || 0) * 10) / 10,
          checkIn: Math.round((summary[0].checkIn || 0) * 10) / 10,
          value: Math.round((summary[0].value || 0) * 10) / 10,
        },
      }
    : {
        count: 0,
        average: 0,
        subRatings: {
          cleanliness: 0,
          accuracy: 0,
          communication: 0,
          location: 0,
          checkIn: 0,
          value: 0,
        },
      };

  res.status(200).json({
    success: true,
    stats,
    reviews,
  });
});

exports.getEligibleBookingsForProperty = asyncHandler(async (req, res) => {
  const { propertyId } = req.params;

  const completedBookings = await Booking.find({
    property: propertyId,
    guest: req.user._id,
    status: 'completed',
  }).select('_id checkIn checkOut nights');

  const reviewedBookings = await Review.find({
    booking: { $in: completedBookings.map((b) => b._id) },
  }).select('booking');

  const reviewedIds = new Set(reviewedBookings.map((r) => r.booking.toString()));
  const eligibleBookings = completedBookings.filter(
    (b) => !reviewedIds.has(b._id.toString())
  );

  res.status(200).json({
    success: true,
    eligibleBookings,
  });
});

exports.createReview = asyncHandler(async (req, res, next) => {
  const { bookingId, rating, comment, subRatings } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  if (booking.guest.toString() !== req.user._id.toString()) {
    return next(
      new AppError('You can only review properties from your own bookings.', 403)
    );
  }

  if (booking.status !== 'completed') {
    return next(
      new AppError('Reviews are only allowed for completed stays.', 403)
    );
  }

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) {
    return next(
      new AppError('You have already submitted a review for this booking.', 409)
    );
  }

  const review = await Review.create({
    property: booking.property,
    booking: booking._id,
    author: req.user._id,
    rating: Number(rating),
    subRatings: subRatings || {},
    comment,
  });

  const populated = await Review.findById(review._id).populate(
    'author',
    'name avatar createdAt'
  );

  res.status(201).json({
    success: true,
    review: populated,
  });
});

exports.deleteReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return next(new AppError('Review not found.', 404));
  }

  if (
    review.author.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    return next(new AppError('You are not authorized to delete this review.', 403));
  }

  await Review.findOneAndDelete({ _id: review._id });

  res.status(200).json({
    success: true,
    message: 'Review deleted successfully.',
  });
});
