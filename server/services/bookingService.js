const crypto = require('crypto');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

const SERVICE_FEE_RATE = 0.12;
const LOCK_TTL_MS = 5000;
const LOCK_MAX_RETRIES = 20;

/**
 * Normalizes an ISO date or Date input to UTC midnight (00:00:00.000Z).
 */
function normalizeToUtcMidnight(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new AppError('Invalid date format provided.', 400);
  }
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function getTodayUtcMidnight() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function calculateBookingPricing(property, checkInDate, checkOutDate) {
  const msPerDay = 1000 * 60 * 60 * 24;
  const nights = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / msPerDay);

  if (nights < 1) {
    throw new AppError('Check-out date must be at least 1 night after check-in.', 400);
  }
  if (nights > 365) {
    throw new AppError('Bookings cannot exceed 365 nights.', 400);
  }

  const pricePerNight = Number(property.pricePerNight);
  const basePrice = Math.round(nights * pricePerNight * 100) / 100;
  const cleaningFee = Math.round(Number(property.cleaningFee || 0) * 100) / 100;
  const serviceFee = Math.round(basePrice * SERVICE_FEE_RATE * 100) / 100;
  const totalPrice = Math.round((basePrice + cleaningFee + serviceFee) * 100) / 100;

  return {
    nights,
    pricePerNight,
    basePrice,
    cleaningFee,
    serviceFee,
    totalPrice,
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function acquirePropertyLock(propertyId) {
  const token = crypto.randomBytes(12).toString('hex');

  for (let attempt = 0; attempt < LOCK_MAX_RETRIES; attempt++) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + LOCK_TTL_MS);

    const locked = await Property.findOneAndUpdate(
      {
        _id: propertyId,
        $or: [
          { 'bookingLock.token': null },
          { 'bookingLock.expiresAt': { $lt: now } },
          { bookingLock: { $exists: false } },
        ],
      },
      {
        $set: {
          bookingLock: { token, expiresAt },
        },
      },
      { new: true }
    );

    if (locked) {
      return { property: locked, token };
    }

    // Check if property exists at all before retrying
    const exists = await Property.exists({ _id: propertyId });
    if (!exists) {
      throw new AppError('Property not found.', 404);
    }

    await sleep(25 + Math.floor(Math.random() * 35));
  }

  throw new AppError(
    'Property is currently processing another reservation. Please try again in a moment.',
    409
  );
}

async function releasePropertyLock(propertyId, token) {
  await Property.updateOne(
    { _id: propertyId, 'bookingLock.token': token },
    { $set: { 'bookingLock.token': null, 'bookingLock.expiresAt': null } }
  ).catch(() => {});
}

async function findOverlappingBooking(propertyId, checkInDate, checkOutDate) {
  return Booking.findOne({
    property: propertyId,
    status: { $in: ['pending', 'confirmed'] },
    checkIn: { $lt: checkOutDate },
    checkOut: { $gt: checkInDate },
  });
}

async function createBookingSafe({
  propertyId,
  guestId,
  checkIn,
  checkOut,
  guestsCount,
  specialRequests = '',
}) {
  const checkInDate = normalizeToUtcMidnight(checkIn);
  const checkOutDate = normalizeToUtcMidnight(checkOut);
  const todayUtc = getTodayUtcMidnight();

  if (checkInDate < todayUtc) {
    throw new AppError('Check-in date cannot be in the past.', 400);
  }
  if (checkOutDate <= checkInDate) {
    throw new AppError('Check-out date must be after check-in date.', 400);
  }

  const { property, token } = await acquirePropertyLock(propertyId);

  try {
    if (!property.isActive) {
      throw new AppError('This property is currently unavailable for booking.', 400);
    }
    if (property.host.toString() === guestId.toString()) {
      throw new AppError('Hosts cannot book their own property.', 400);
    }
    if (Number(guestsCount) > property.maxGuests) {
      throw new AppError(
        `This property accommodates a maximum of ${property.maxGuests} guests.`,
        400
      );
    }

    const overlap = await findOverlappingBooking(propertyId, checkInDate, checkOutDate);
    if (overlap) {
      throw new AppError(
        'Selected dates overlap with an existing reservation. Please choose different dates.',
        409
      );
    }

    const pricing = calculateBookingPricing(property, checkInDate, checkOutDate);

    const booking = await Booking.create({
      property: property._id,
      guest: guestId,
      host: property.host,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      nights: pricing.nights,
      guestsCount: Number(guestsCount),
      pricePerNight: pricing.pricePerNight,
      cleaningFee: pricing.cleaningFee,
      serviceFee: pricing.serviceFee,
      totalPrice: pricing.totalPrice,
      status: property.instantBook ? 'confirmed' : 'pending',
      specialRequests,
    });

    return booking;
  } finally {
    await releasePropertyLock(propertyId, token);
  }
}

module.exports = {
  SERVICE_FEE_RATE,
  normalizeToUtcMidnight,
  getTodayUtcMidnight,
  calculateBookingPricing,
  findOverlappingBooking,
  createBookingSafe,
};
