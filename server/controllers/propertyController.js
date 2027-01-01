const Property = require('../models/Property');
const Booking = require('../models/Booking');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const {
  uploadImagesToStorage,
  deleteImageFromStorage,
} = require('../middleware/upload');
const { normalizeToUtcMidnight } = require('../services/bookingService');

function parseJSONField(value, fallback) {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

exports.getProperties = asyncHandler(async (req, res) => {
  const {
    search,
    city,
    country,
    category,
    propertyType,
    minPrice,
    maxPrice,
    guests,
    bedrooms,
    amenities,
    checkIn,
    checkOut,
    featured,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { 'location.city': regex },
      { 'location.country': regex },
      { 'location.address': regex },
      { category: regex },
    ];
  }

  if (city && city.trim()) {
    const escapedCity = city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter['location.city'] = new RegExp(escapedCity, 'i');
  }
  if (country && country.trim()) {
    const escapedCountry = country.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter['location.country'] = new RegExp(escapedCountry, 'i');
  }
  if (category && category !== 'All') {
    filter.category = category;
  }
  if (propertyType && propertyType !== 'All') {
    filter.propertyType = propertyType;
  }
  if (featured === 'true') {
    filter.isFeatured = true;
  }

  if (minPrice || maxPrice) {
    filter.pricePerNight = {};
    if (minPrice) filter.pricePerNight.$gte = Number(minPrice);
    if (maxPrice) filter.pricePerNight.$lte = Number(maxPrice);
  }

  if (guests) {
    filter.maxGuests = { $gte: Number(guests) };
  }
  if (bedrooms) {
    filter.bedrooms = { $gte: Number(bedrooms) };
  }

  if (amenities) {
    const list = Array.isArray(amenities)
      ? amenities
      : String(amenities)
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean);
    if (list.length > 0) {
      filter.amenities = { $all: list };
    }
  }

  // Exclude properties with overlapping active bookings when date filter is supplied
  if (checkIn && checkOut) {
    const start = normalizeToUtcMidnight(checkIn);
    const end = normalizeToUtcMidnight(checkOut);
    if (end > start) {
      const bookedPropertyIds = await Booking.distinct('property', {
        status: { $in: ['pending', 'confirmed'] },
        checkIn: { $lt: end },
        checkOut: { $gt: start },
      });
      if (bookedPropertyIds.length > 0) {
        filter._id = { $nin: bookedPropertyIds };
      }
    }
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { pricePerNight: 1 },
    price_desc: { pricePerNight: -1 },
    rating: { ratingAverage: -1, reviewCount: -1 },
    featured: { isFeatured: -1, ratingAverage: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [properties, total] = await Promise.all([
    Property.find(filter)
      .populate('host', 'name avatar createdAt')
      .select('-bookingLock')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Property.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    properties,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

exports.getPropertyById = asyncHandler(async (req, res, next) => {
  const property = await Property.findById(req.params.id)
    .populate('host', 'name avatar bio createdAt')
    .select('-bookingLock');

  if (!property || !property.isActive) {
    return next(new AppError('Property not found.', 404));
  }

  res.status(200).json({
    success: true,
    property,
  });
});

exports.getPropertyMeta = asyncHandler(async (req, res) => {
  const destinations = await Property.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: { city: '$location.city', country: '$location.country' },
        count: { $sum: 1 },
        avgPrice: { $avg: '$pricePerNight' },
        sampleImage: { $first: { $arrayElemAt: ['$images.url', 0] } },
      },
    },
    { $sort: { count: -1, avgPrice: 1 } },
    { $limit: 8 },
  ]);

  res.status(200).json({
    success: true,
    categories: Property.CATEGORIES,
    propertyTypes: Property.PROPERTY_TYPES,
    amenities: Property.AMENITIES,
    popularDestinations: destinations.map((d) => ({
      city: d._id.city,
      country: d._id.country,
      count: d.count,
      avgPrice: Math.round(d.avgPrice),
      image: d.sampleImage,
    })),
  });
});

exports.createProperty = asyncHandler(async (req, res, next) => {
  const location = parseJSONField(req.body.location, req.body.location);
  const amenities = parseJSONField(req.body.amenities, req.body.amenities || []);
  const houseRules = parseJSONField(req.body.houseRules, req.body.houseRules || []);
  const imageUrls = parseJSONField(req.body.imageUrls, []);

  const uploadedImages = await uploadImagesToStorage(req.files || []);
  const urlImages = Array.isArray(imageUrls)
    ? imageUrls
        .filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
        .map((url) => ({ url: url.trim(), publicId: '' }))
    : [];

  const images = [...uploadedImages, ...urlImages];
  if (images.length === 0) {
    return next(
      new AppError('Please provide at least one uploaded image or valid image URL.', 400)
    );
  }

  let property;
  try {
    property = await Property.create({
      host: req.user._id,
      title: req.body.title,
      description: req.body.description,
      propertyType: req.body.propertyType || 'Apartment',
      category: req.body.category,
      location,
      pricePerNight: Number(req.body.pricePerNight),
      cleaningFee: Number(req.body.cleaningFee || 0),
      maxGuests: Number(req.body.maxGuests),
      bedrooms: Number(req.body.bedrooms ?? 1),
      beds: Number(req.body.beds ?? 1),
      bathrooms: Number(req.body.bathrooms ?? 1),
      amenities: Array.isArray(amenities) ? amenities : [],
      houseRules: Array.isArray(houseRules) ? houseRules : [],
      instantBook: req.body.instantBook !== 'false' && req.body.instantBook !== false,
      images,
    });

    // Upgrade guest to host automatically after listing is persisted
    if (req.user.role === 'guest') {
      await User.findByIdAndUpdate(req.user._id, { role: 'host' });
    }
  } catch (err) {
    await Promise.all(uploadedImages.map((img) => deleteImageFromStorage(img.publicId)));
    throw err;
  }

  const populated = await Property.findById(property._id)
    .populate('host', 'name avatar')
    .select('-bookingLock');

  res.status(201).json({
    success: true,
    property: populated,
  });
});

exports.updateProperty = asyncHandler(async (req, res, next) => {
  const property = await Property.findById(req.params.id);
  if (!property) {
    return next(new AppError('Property not found.', 404));
  }

  if (
    property.host.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    return next(new AppError('You are not authorized to update this listing.', 403));
  }

  const location = parseJSONField(req.body.location, req.body.location);
  const amenities = parseJSONField(req.body.amenities, req.body.amenities);
  const houseRules = parseJSONField(req.body.houseRules, req.body.houseRules);
  const retainedImages = parseJSONField(req.body.retainedImages, null);
  const imageUrls = parseJSONField(req.body.imageUrls, []);

  const uploadedImages = await uploadImagesToStorage(req.files || []);
  const urlImages = Array.isArray(imageUrls)
    ? imageUrls
        .filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
        .map((url) => ({ url: url.trim(), publicId: '' }))
    : [];

  const previousImages = [...property.images];
  let nextImages = property.images;
  if (Array.isArray(retainedImages) || uploadedImages.length > 0 || urlImages.length > 0) {
    const baseImages = Array.isArray(retainedImages) ? retainedImages : property.images;
    nextImages = [...baseImages, ...uploadedImages, ...urlImages];
    if (nextImages.length === 0) {
      await Promise.all(uploadedImages.map((img) => deleteImageFromStorage(img.publicId)));
      return next(new AppError('Property must retain at least one image.', 400));
    }
  }

  const stringFields = ['title', 'description', 'propertyType', 'category'];
  for (const field of stringFields) {
    if (req.body[field] !== undefined) {
      property[field] = req.body[field];
    }
  }

  const numericFields = ['pricePerNight', 'cleaningFee', 'maxGuests', 'bedrooms', 'beds', 'bathrooms'];
  for (const field of numericFields) {
    if (req.body[field] !== undefined) {
      property[field] = Number(req.body[field]);
    }
  }

  if (req.body.instantBook !== undefined) {
    property.instantBook = req.body.instantBook !== 'false' && req.body.instantBook !== false;
  }
  if (req.body.isActive !== undefined) {
    property.isActive = req.body.isActive !== 'false' && req.body.isActive !== false;
  }

  if (location) property.location = location;
  if (Array.isArray(amenities)) property.amenities = amenities;
  if (Array.isArray(houseRules)) property.houseRules = houseRules;
  property.images = nextImages;

  try {
    await property.save();
  } catch (err) {
    await Promise.all(uploadedImages.map((img) => deleteImageFromStorage(img.publicId)));
    throw err;
  }

  // Clean up any removed images after DB update succeeds
  const keptIds = new Set(nextImages.map((img) => img.publicId).filter(Boolean));
  const removedOld = previousImages.filter((img) => img.publicId && !keptIds.has(img.publicId));
  if (removedOld.length > 0) {
    await Promise.all(removedOld.map((img) => deleteImageFromStorage(img.publicId)));
  }

  const updated = await Property.findById(property._id)
    .populate('host', 'name avatar')
    .select('-bookingLock');

  res.status(200).json({
    success: true,
    property: updated,
  });
});

exports.deleteProperty = asyncHandler(async (req, res, next) => {
  const property = await Property.findById(req.params.id);
  if (!property) {
    return next(new AppError('Property not found.', 404));
  }

  if (
    property.host.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    return next(new AppError('You are not authorized to delete this listing.', 403));
  }

  const activeBookings = await Booking.countDocuments({
    property: property._id,
    status: { $in: ['pending', 'confirmed'] },
    checkOut: { $gte: new Date() },
  });

  if (activeBookings > 0) {
    return next(
      new AppError(
        'Cannot delete a listing with active upcoming reservations. Cancel or complete them first.',
        409
      )
    );
  }

  await Promise.all(property.images.map((img) => deleteImageFromStorage(img.publicId)));
  await Property.findByIdAndDelete(property._id);

  res.status(200).json({
    success: true,
    message: 'Property deleted successfully.',
  });
});
