const express = require('express');
const propertyController = require('../controllers/propertyController');
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const {
  validate,
  propertyCreateRules,
  propertyUpdateRules,
  mongoIdParam,
} = require('../validators');

const router = express.Router();

const parseMultipartJsonFields = (req, res, next) => {
  const jsonKeys = ['location', 'amenities', 'houseRules', 'imageUrls', 'retainedImages'];
  for (const key of jsonKeys) {
    if (typeof req.body[key] === 'string') {
      try {
        req.body[key] = JSON.parse(req.body[key]);
      } catch {
        // Leave as-is so validator catches invalid input
      }
    }
  }
  next();
};

router.get('/meta', propertyController.getPropertyMeta);
router.get('/', propertyController.getProperties);
router.get('/:id', mongoIdParam('id'), validate, propertyController.getPropertyById);

router.post(
  '/',
  protect,
  upload.array('images', 8),
  parseMultipartJsonFields,
  propertyCreateRules,
  validate,
  propertyController.createProperty
);

router.put(
  '/:id',
  protect,
  mongoIdParam('id'),
  upload.array('images', 8),
  parseMultipartJsonFields,
  propertyUpdateRules,
  validate,
  propertyController.updateProperty
);

router.delete(
  '/:id',
  protect,
  mongoIdParam('id'),
  validate,
  propertyController.deleteProperty
);

module.exports = router;
