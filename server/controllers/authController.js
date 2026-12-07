const User = require('../models/User');
const Property = require('../models/Property');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middleware/auth');

exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  const assignedRole = role === 'host' ? 'host' : 'guest';
  const user = await User.create({
    name,
    email,
    password,
    role: assignedRole,
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: user.toSafeObject(),
  });
});

exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    token,
    user: user.toSafeObject(),
  });
});

exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'wishlist',
    match: { isActive: true },
    select: 'title location pricePerNight images ratingAverage reviewCount category maxGuests bedrooms beds bathrooms',
  });

  res.status(200).json({
    success: true,
    user: user.toSafeObject(),
  });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'phone', 'bio', 'avatar'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    user: user.toSafeObject(),
  });
});

exports.becomeHost = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.role === 'guest') {
    user.role = 'host';
    await user.save();
  }

  res.status(200).json({
    success: true,
    message: 'Host capabilities enabled for your account.',
    user: user.toSafeObject(),
  });
});

exports.getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'wishlist',
    match: { isActive: true },
    populate: { path: 'host', select: 'name avatar' },
  });

  res.status(200).json({
    success: true,
    wishlist: user.wishlist || [],
  });
});

exports.toggleWishlist = asyncHandler(async (req, res, next) => {
  const { propertyId } = req.params;
  const property = await Property.findById(propertyId);
  if (!property || !property.isActive) {
    return next(new AppError('Property not found.', 404));
  }

  const user = await User.findById(req.user._id);
  const exists = user.wishlist.some((id) => id.toString() === propertyId);

  if (exists) {
    user.wishlist = user.wishlist.filter((id) => id.toString() !== propertyId);
  } else {
    user.wishlist.push(property._id);
  }
  await user.save();

  const updated = await User.findById(req.user._id).populate({
    path: 'wishlist',
    match: { isActive: true },
    populate: { path: 'host', select: 'name avatar' },
  });

  res.status(200).json({
    success: true,
    saved: !exists,
    wishlistIds: updated.wishlist.map((p) => p._id.toString()),
    wishlist: updated.wishlist,
  });
});
