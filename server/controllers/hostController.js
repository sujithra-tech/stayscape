const Property = require('../models/Property');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { releaseBookingNights } = require('../services/bookingService');

exports.getHostDashboard = asyncHandler(async (req, res) => {
  const hostId = req.user._id;

  const [properties, bookings] = await Promise.all([
    Property.find({ host: hostId }).select('-bookingLock').sort({ createdAt: -1 }),
    Booking.find({ host: hostId })
      .populate('property', 'title location images pricePerNight')
      .populate('guest', 'name email avatar')
      .sort({ checkIn: 1 }),
  ]);

  const now = new Date();
  let totalRevenue = 0;
  let confirmedBookings = 0;
  let pendingRequests = 0;
  let completedBookings = 0;
  let cancelledBookings = 0;

  const revenueByProperty = {};
  const bookingCountByProperty = {};

  for (const b of bookings) {
    const propId = b.property?._id?.toString();
    if (b.status === 'confirmed' || b.status === 'completed') {
      const hostNet = b.totalPrice - b.serviceFee;
      totalRevenue += hostNet;
      if (propId) {
        revenueByProperty[propId] = (revenueByProperty[propId] || 0) + hostNet;
      }
    }
    if (propId && b.status !== 'cancelled') {
      bookingCountByProperty[propId] = (bookingCountByProperty[propId] || 0) + 1;
    }

    if (b.status === 'confirmed') confirmedBookings += 1;
    else if (b.status === 'pending') pendingRequests += 1;
    else if (b.status === 'completed') completedBookings += 1;
    else if (b.status === 'cancelled') cancelledBookings += 1;
  }

  // Monthly revenue across the last 6 months
  const monthBuckets = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    monthBuckets.push({ key, label, revenue: 0, bookings: 0 });
  }
  const bucketMap = new Map(monthBuckets.map((m) => [m.key, m]));

  for (const b of bookings) {
    if (b.status === 'confirmed' || b.status === 'completed') {
      const d = new Date(b.checkIn);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.revenue = Math.round((bucket.revenue + (b.totalPrice - b.serviceFee)) * 100) / 100;
        bucket.bookings += 1;
      }
    }
  }

  const upcomingReservations = bookings
    .filter(
      (b) =>
        (b.status === 'confirmed' || b.status === 'pending') &&
        new Date(b.checkOut) >= new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    )
    .slice(0, 10);

  const enrichedProperties = properties.map((p) => {
    const obj = p.toObject();
    obj.bookingsCount = bookingCountByProperty[p._id.toString()] || 0;
    obj.revenue = Math.round((revenueByProperty[p._id.toString()] || 0) * 100) / 100;
    return obj;
  });

  res.status(200).json({
    success: true,
    stats: {
      totalProperties: properties.length,
      activeProperties: properties.filter((p) => p.isActive).length,
      totalBookings: bookings.length,
      confirmedBookings,
      pendingRequests,
      completedBookings,
      cancelledBookings,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
    },
    revenueByMonth: monthBuckets,
    upcomingReservations,
    properties: enrichedProperties,
    bookings: [...bookings].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
  });
});

exports.updateHostBookingStatus = asyncHandler(async (req, res, next) => {
  const { status, reason } = req.body;
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return next(new AppError('Booking not found.', 404));
  }

  if (
    booking.host.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    return next(new AppError('You are not authorized to manage this booking.', 403));
  }

  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  };

  if (!validTransitions[booking.status]?.includes(status)) {
    return next(
      new AppError(
        `Cannot transition booking from "${booking.status}" to "${status}".`,
        400
      )
    );
  }

  booking.status = status;
  if (status === 'cancelled') {
    booking.cancellationReason = reason || 'Declined or cancelled by host';
    booking.cancelledAt = new Date();
    booking.cancelledBy = req.user._id;
  }

  await booking.save();
  if (status === 'cancelled') {
    await releaseBookingNights(booking._id);
  }

  const populated = await Booking.findById(booking._id)
    .populate('property', 'title location images pricePerNight')
    .populate('guest', 'name email avatar');

  res.status(200).json({
    success: true,
    booking: populated,
  });
});
