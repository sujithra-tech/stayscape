const mongoose = require('mongoose');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const BookedNight = require('../models/BookedNight');
const AppError = require('../utils/AppError');

const SERVICE_FEE_RATE = 0.12;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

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
  const nights = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / MS_PER_DAY);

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

function buildNightDocs(propertyId, bookingId, checkInDate, checkOutDate) {
  const nights = Math.round((checkOutDate.getTime() - checkInDate.getTime()) / MS_PER_DAY);
  const docs = [];
  for (let i = 0; i < nights; i++) {
    docs.push({
      property: propertyId,
      booking: bookingId,
      date: new Date(checkInDate.getTime() + i * MS_PER_DAY),
    });
  }
  return docs;
}

async function reserveNightsForBooking(propertyId, bookingId, checkInDate, checkOutDate, session = null) {
  const nightDocs = buildNightDocs(propertyId, bookingId, checkInDate, checkOutDate);
  const options = session ? { ordered: true, session } : { ordered: true };
  await BookedNight.insertMany(nightDocs, options);
}

async function releaseBookingNights(bookingId, session = null) {
  const options = session ? { session } : {};
  await BookedNight.deleteMany({ booking: bookingId }, options);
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

  const property = await Property.findById(propertyId);
  if (!property) {
    throw new AppError('Property not found.', 404);
  }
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

  const pricing = calculateBookingPricing(property, checkInDate, checkOutDate);
  const bookingId = new mongoose.Types.ObjectId();

  const bookingPayload = {
    _id: bookingId,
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
  };

  // Use a MongoDB transaction on replica sets (Atlas), with atomic BookedNight
  // unique-index reservation protecting both transactional and standalone topologies.
  let session = null;
  try {
    session = await mongoose.startSession();
    let created = null;

    try {
      await session.withTransaction(async () => {
        await reserveNightsForBooking(
          property._id,
          bookingId,
          checkInDate,
          checkOutDate,
          session
        );
        const [doc] = await Booking.create([bookingPayload], { session });
        created = doc;
      });
      return created;
    } catch (txErr) {
      // Standalone mongod / non-replica-set throws IllegalOperation for transactions
      const isNotReplicaSet =
        txErr?.code === 20 ||
        /Transaction numbers are only allowed on a replica set/i.test(txErr?.message || '');

      if (!isNotReplicaSet) {
        if (txErr?.code === 11000) {
          throw new AppError(
            'Selected dates overlap with an existing reservation. Please choose different dates.',
            409
          );
        }
        throw txErr;
      }
    }
  } finally {
    if (session) {
      await session.endSession().catch(() => {});
    }
  }

  // Fallback for standalone MongoDB (e.g. local dev / in-memory test server):
  // BookedNight unique index { property, date } still enforces atomicity.
  try {
    await reserveNightsForBooking(property._id, bookingId, checkInDate, checkOutDate);
    const booking = await Booking.create(bookingPayload);
    return booking;
  } catch (err) {
    await releaseBookingNights(bookingId).catch(() => {});
    if (err?.code === 11000) {
      throw new AppError(
        'Selected dates overlap with an existing reservation. Please choose different dates.',
        409
      );
    }
    throw err;
  }
}

module.exports = {
  SERVICE_FEE_RATE,
  normalizeToUtcMidnight,
  getTodayUtcMidnight,
  calculateBookingPricing,
  findOverlappingBooking,
  reserveNightsForBooking,
  releaseBookingNights,
  createBookingSafe,
};
