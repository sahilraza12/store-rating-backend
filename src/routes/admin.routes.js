
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { validateSignup } = require('../middlewares/validator.middleware');

// Protect all admin routes
router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', adminController.getDashboardMetrics);
router.post('/users', validateSignup, adminController.createUser);
router.post('/stores', adminController.createStore);
router.get('/users', adminController.getAllUsers);
router.get('/stores', adminController.getAllStores);

module.exports = router;