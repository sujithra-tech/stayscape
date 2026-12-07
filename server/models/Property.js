const mongoose = require('mongoose');

const PROPERTY_TYPES = [
  'Apartment',
  'House',
  'Villa',
  'Cabin',
  'Loft',
  'Cottage',
  'Resort',
  'Treehouse',
  'Tiny Home',
];

const CATEGORIES = [
  'Beachfront',
  'Cabins',
  'Trending',
  'Amazing Views',
  'Luxury',
  'Countryside',
  'City',
  'Lakefront',
  'Pool',
  'Camping',
];

const AMENITIES = [
  'WiFi',
  'Kitchen',
  'Pool',
  'Air Conditioning',
  'Free Parking',
  'Workspace',
  'TV',
  'Washer',
  'Pet Friendly',
  'Gym',
  'Hot Tub',
  'Fireplace',
];

const propertySchema = new mongoose.Schema(
  {
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Property host is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Property description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    propertyType: {
      type: String,
      enum: PROPERTY_TYPES,
      default: 'Apartment',
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: [true, 'Category is required'],
      index: true,
    },
    location: {
      address: { type: String, required: [true, 'Street address is required'], trim: true },
      city: { type: String, required: [true, 'City is required'], trim: true, index: true },
      state: { type: String, trim: true, default: '' },
      country: { type: String, required: [true, 'Country is required'], trim: true, index: true },
      zipCode: { type: String, trim: true, default: '' },
      coordinates: {
        lat: {
          type: Number,
          required: [true, 'Latitude is required'],
          min: [-90, 'Latitude must be >= -90'],
          max: [90, 'Latitude must be <= 90'],
        },
        lng: {
          type: Number,
          required: [true, 'Longitude is required'],
          min: [-180, 'Longitude must be >= -180'],
          max: [180, 'Longitude must be <= 180'],
        },
      },
    },
    pricePerNight: {
      type: Number,
      required: [true, 'Price per night is required'],
      min: [1, 'Price per night must be at least 1'],
      index: true,
    },
    cleaningFee: {
      type: Number,
      default: 0,
      min: [0, 'Cleaning fee cannot be negative'],
    },
    maxGuests: {
      type: Number,
      required: [true, 'Maximum guests is required'],
      min: [1, 'Must accommodate at least 1 guest'],
      max: [30, 'Maximum guests cannot exceed 30'],
      index: true,
    },
    bedrooms: {
      type: Number,
      default: 1,
      min: [0, 'Bedrooms cannot be negative'],
    },
    beds: {
      type: Number,
      default: 1,
      min: [1, 'Must have at least 1 bed'],
    },
    bathrooms: {
      type: Number,
      default: 1,
      min: [0.5, 'Must have at least 0.5 bathrooms'],
    },
    amenities: {
      type: [String],
      default: [],
    },
    images: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String, default: '' },
          caption: { type: String, default: '' },
        },
      ],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one property image is required',
      },
    },
    houseRules: {
      type: [String],
      default: [],
    },
    instantBook: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Atomic lease lock used to serialize concurrent booking attempts per property
    bookingLock: {
      token: { type: String, default: null },
      expiresAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
  }
);

propertySchema.index({
  title: 'text',
  description: 'text',
  'location.city': 'text',
  'location.country': 'text',
  'location.address': 'text',
  category: 'text',
});

propertySchema.statics.PROPERTY_TYPES = PROPERTY_TYPES;
propertySchema.statics.CATEGORIES = CATEGORIES;
propertySchema.statics.AMENITIES = AMENITIES;

module.exports = mongoose.model('Property', propertySchema);
