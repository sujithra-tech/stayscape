const { body, param, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');
const Property = require('../models/Property');

const validate = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const formatted = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(
      new AppError(formatted.map((e) => e.message).join('. '), 400, formatted)
    );
  }
  next();
};

const registerRules = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage(
      'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),
  body('role')
    .optional()
    .isIn(['guest', 'host'])
    .withMessage('Role must be either guest or host'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const updateProfileRules = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters'),
  body('phone').optional().trim().isLength({ max: 30 }).withMessage('Phone is too long'),
  body('bio').optional().trim().isLength({ max: 500 }).withMessage('Bio max 500 characters'),
  body('avatar')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Avatar must be a valid HTTP/HTTPS URL'),
];

const propertyCreateRules = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 120 })
    .withMessage('Title must be between 5 and 120 characters'),
  body('description')
    .trim()
    .isLength({ min: 20, max: 3000 })
    .withMessage('Description must be between 20 and 3000 characters'),
  body('category')
    .isIn(Property.CATEGORIES)
    .withMessage('Invalid property category'),
  body('propertyType')
    .optional()
    .isIn(Property.PROPERTY_TYPES)
    .withMessage('Invalid property type'),
  body('pricePerNight')
    .isFloat({ min: 1, max: 100000 })
    .withMessage('Price per night must be a positive number'),
  body('cleaningFee')
    .optional()
    .isFloat({ min: 0, max: 10000 })
    .withMessage('Cleaning fee must be 0 or greater'),
  body('maxGuests')
    .isInt({ min: 1, max: 30 })
    .withMessage('Max guests must be between 1 and 30'),
  body('bedrooms')
    .optional()
    .isInt({ min: 0, max: 30 })
    .withMessage('Bedrooms must be 0 or greater'),
  body('beds')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Beds must be at least 1'),
  body('bathrooms')
    .optional()
    .isFloat({ min: 0.5, max: 30 })
    .withMessage('Bathrooms must be at least 0.5'),
  body('location.address').trim().notEmpty().withMessage('Street address is required'),
  body('location.city').trim().notEmpty().withMessage('City is required'),
  body('location.country').trim().notEmpty().withMessage('Country is required'),
  body('location.coordinates.lat')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),
  body('location.coordinates.lng')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180'),
];

const propertyUpdateRules = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 120 })
    .withMessage('Title must be between 5 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 20, max: 3000 })
    .withMessage('Description must be between 20 and 3000 characters'),
  body('category')
    .optional()
    .isIn(Property.CATEGORIES)
    .withMessage('Invalid property category'),
  body('propertyType')
    .optional()
    .isIn(Property.PROPERTY_TYPES)
    .withMessage('Invalid property type'),
  body('pricePerNight')
    .optional()
    .isFloat({ min: 1, max: 100000 })
    .withMessage('Price per night must be a positive number'),
  body('cleaningFee')
    .optional()
    .isFloat({ min: 0, max: 10000 })
    .withMessage('Cleaning fee must be 0 or greater'),
  body('maxGuests')
    .optional()
    .isInt({ min: 1, max: 30 })
    .withMessage('Max guests must be between 1 and 30'),
  body('bedrooms')
    .optional()
    .isInt({ min: 0, max: 30 })
    .withMessage('Bedrooms must be 0 or greater'),
  body('beds')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Beds must be at least 1'),
  body('bathrooms')
    .optional()
    .isFloat({ min: 0.5, max: 30 })
    .withMessage('Bathrooms must be at least 0.5'),
  body('location.coordinates.lat')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),
  body('location.coordinates.lng')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180'),
];

const bookingCreateRules = [
  body('propertyId').isMongoId().withMessage('Valid propertyId is required'),
  body('checkIn').isISO8601().withMessage('Valid check-in date is required'),
  body('checkOut').isISO8601().withMessage('Valid check-out date is required'),
  body('guestsCount')
    .isInt({ min: 1, max: 30 })
    .withMessage('Guests count must be at least 1'),
  body('specialRequests')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Special requests cannot exceed 500 characters'),
];

const reviewCreateRules = [
  body('bookingId').isMongoId().withMessage('Valid bookingId is required'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be an integer between 1 and 5'),
  body('comment')
    .trim()
    .isLength({ min: 10, max: 1500 })
    .withMessage('Comment must be between 10 and 1500 characters'),
];

const mongoIdParam = (name = 'id') => [
  param(name).isMongoId().withMessage(`Invalid ${name}`),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  updateProfileRules,
  propertyCreateRules,
  propertyUpdateRules,
  bookingCreateRules,
  reviewCreateRules,
  mongoIdParam,
};
