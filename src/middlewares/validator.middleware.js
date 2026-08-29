const { body, validationResult } = require('express-validator');

// Regex: 8-16 chars, >=1 uppercase, >=1 special character
const passwordRegex = /^(?=.*[A-Z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,16}$/;

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map((err) => ({ field: err.path, message: err.msg }))
    });
  }
  next();
};

const validateSignup = [
  body('name')
    .trim()
    .isLength({ min: 20, max: 60 })
    .withMessage('Name must be between 20 and 60 characters long.'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),
  body('password')
    .matches(passwordRegex)
    .withMessage('Password must be 8-16 characters and contain at least one uppercase letter and one special character.'),
  body('address')
    .trim()
    .notEmpty()
    .withMessage('Address is required.')
    .isLength({ max: 400 })
    .withMessage('Address must not exceed 400 characters.'),
  handleValidationErrors
];

const validateLogin = [
  body('email').trim().isEmail().withMessage('Valid email is required.').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
  handleValidationErrors
];

const validateUpdatePassword = [
  body('currentPassword').notEmpty().withMessage('Current password is required.'),
  body('newPassword')
    .matches(passwordRegex)
    .withMessage('New password must be 8-16 characters, containing at least one uppercase letter and one special character.'),
  handleValidationErrors
];

module.exports = {
  validateSignup,
  validateLogin,
  validateUpdatePassword
};