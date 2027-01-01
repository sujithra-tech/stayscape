const mongoose = require('mongoose');

/**
 * Atomic per-night reservation slot.
 * The unique compound index on { property, date } prevents double bookings
 * at the database engine level without relying on timed locks.
 */
const bookedNightSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

bookedNightSchema.index({ property: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('BookedNight', bookedNightSchema);
