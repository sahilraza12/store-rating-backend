const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { validateSignup, validateLogin, validateUpdatePassword } = require('../middlewares/validator.middleware');
const { authenticate } = require('../middlewares/auth.middleware');

// Public
router.post('/signup', validateSignup, authController.signup);
router.post('/login', validateLogin, authController.login);

// Protected
router.put('/update-password', authenticate, validateUpdatePassword, authController.updatePassword);
router.get('/me', authenticate, authController.getMe);

module.exports = router;