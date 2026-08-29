const express = require('express');
const router = express.Router();
const storeController = require('../controllers/store.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

// Normal User Routes
router.get('/', authenticate, authorize('USER', 'ADMIN'), storeController.getUserStoreList);
router.post('/rate', authenticate, authorize('USER'), storeController.submitOrUpdateRating);

// Store Owner Route
router.get('/owner/dashboard', authenticate, authorize('STORE_OWNER'), storeController.getStoreOwnerDashboard);

module.exports = router;