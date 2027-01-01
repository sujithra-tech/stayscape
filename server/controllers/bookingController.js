const Booking = require('../models/Booking');
const Property = require('../models/Property');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  createBookingSafe,
  calculateBookingPricing,
  findOverlappingBooking,
  releaseBookingNights,
  normalizeToUtcMidnight,
  getTodayUtcMidnight,
} = require('../services/bookingService');

exports.getPropertyAvailability = asyncHandler(async (req, res, next) => {
  const { propertyId } = req.params;
  const { checkIn, checkOut } = req.query;

  const property = await Property.findById(propertyId).select(
    'pricePerNight cleaningFee maxGuests isActive instantBook'
  );
  if (!property || !property.isActive) {
    return next(new AppError('Property not found.', 404));
  }

  const todayUtc = getTodayUtcMidnight();
  const activeBookings = await Booking.find({
    property: propertyId,
    status: { $in: ['pending', 'confirmed'] },
    checkOut: { $gte: todayUtc },
  })
    .select('checkIn checkOut status')
    .sort({ checkIn: 1 });

  const bookedRanges = activeBookings.map((b) => ({
    checkIn: b.checkIn,
    checkOut: b.checkOut,
  }));

  let available = true;
  let conflictMessage = null;
  let pricing = null;

  if (checkIn && checkOut) {
    const start = normalizeToUtcMidnight(checkIn);
    const end = normalizeToUtcMidnight(checkOut);

    if (start < todayUtc) {
      available = false;
      conflictMessage = 'Check-in date cannot be in the past.';
    } else if (end <= start) {
      available = false;
      conflictMessage = 'Check-out must be after check-in.';
    } else {
      const overlap = await findOverlappingBooking(propertyId, start, end);
      if (overlap) {
        available = false;
        conflictMessage = 'Selected dates are already booked.';
      }
      pricing = calculateBookingPricing(property, start, end);
    }
  }

  res.status(200).json({
    success: true,
    available,
    conflictMessage,
    pricing,
    bookedRanges,
  });
});

exports.createBooking = asyncHandler(async (req, res) => {
  const { propertyId, checkIn, checkOut, guestsCount, specialRequests } = req.body;

  const booking = await createBookingSafe({
    propertyId,
    guestId: req.user._id,
    checkIn,
    checkOut,
    guestsCount,
    specialRequests,
  });

  const populated = await Booking.findById(booking._id)
    .populate('property', 'title location images pricePerNight')
    .populate('host', 'name email avatar');

  res.status(201).json({
    success: true,
    booking: populated,
  });
});

exports.getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ guest: req.user._id })
    .populate('property', 'title location images pricePerNight ratingAverage category')
    .populate('host', 'name avatar email')
    .sort({ createdAt: -1 });

  const bookingIds = bookings.map((b) => b._id);
  const existingReviews = await Review.find({ booking: { $in: bookingIds } }).select('booking');
  const reviewedSet = new Set(existingReviews.map((r) => r.booking.toString()));

  const enriched = bookings.map((b) => {
    const obj = b.toObject();
    obj.hasReview = reviewedSet.has(b._id.toString());
    obj.canReview = b.status === 'completed' && !obj.hasReview;
    return obj;
  });

  res.status(200).json({
    success: true,
    bookings: enriched,
  });
});

exports.getBookingById = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id)
    .populate('property', 'title location images pricePerNight maxGuests')
    .populate('guest', 'name email avatar')
    .populate('host', 'name email avatar');

  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  const userId = req.user._id.toString();
  if (
    booking.guest._id.toString() !== userId &&
    booking.host._id.toString() !== userId &&
    req.user.role !== 'admin'
  ) {
    return next(new AppError('You are not authorized to view this booking.', 403));
  }

  res.status(200).json({
    success: true,
    booking,
  });
});

exports.cancelBooking = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  const userId = req.user._id.toString();
  const isGuest = booking.guest.toString() === userId;
  const isHost = booking.host.toString() === userId;

  if (!isGuest && !isHost && req.user.role !== 'admin') {
    return next(new AppError('You are not authorized to cancel this booking.', 403));
  }

  if (booking.status === 'cancelled') {
    return next(new AppError('This booking is already cancelled.', 400));
  }
  if (booking.status === 'completed') {
    return next(new AppError('Completed bookings cannot be cancelled.', 400));
  }

  booking.status = 'cancelled';
  booking.cancellationReason = req.body?.reason || (isHost ? 'Cancelled by host' : 'Cancelled by guest');
  booking.cancelledAt = new Date();
  booking.cancelledBy = req.user._id;
  await booking.save();
  await releaseBookingNights(booking._id);

  const populated = await Booking.findById(booking._id)
    .populate('property', 'title location images pricePerNight')
    .populate('host', 'name avatar');

  res.status(200).json({
    success: true,
    booking: populated,
  });
});
