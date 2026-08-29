const bcrypt = require('bcryptjs');
const prisma = require('../config/db');
const { sendOtpEmail } = require('../config/email');

// Helper to generate 6-digit OTP
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

// 1. Send OTP for Signup (Check if email already exists)
const sendSignupOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    // Clear old OTPs for this email & purpose
    await prisma.otpVerification.deleteMany({ where: { email, purpose: 'SIGNUP' } });
    await prisma.otpVerification.create({
      data: { email, otp, purpose: 'SIGNUP', expiresAt }
    });

    await sendOtpEmail(email, otp, 'SIGNUP');
    return res.status(200).json({ success: true, message: 'OTP sent to your email successfully.' });
  } catch (error) {
    console.error('Send Signup OTP Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send OTP email.' });
  }
};

// 2. Verify OTP & Finalize Registration
const verifySignupAndRegister = async (req, res) => {
  try {
    const { name, email, password, address, otp } = req.body;

    const record = await prisma.otpVerification.findFirst({
      where: { email, purpose: 'SIGNUP', otp },
      orderBy: { createdAt: 'desc' }
    });

    if (!record || new Date() > record.expiresAt) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, address, role: 'USER' }
    });

    // Clean up OTP record
    await prisma.otpVerification.deleteMany({ where: { email } });

    return res.status(201).json({ success: true, message: 'Email verified and account registered successfully.', user });
  } catch (error) {
    console.error('Verify Signup Error:', error);
    return res.status(500).json({ success: false, message: 'Registration failed.' });
  }
};

// 3. Send OTP for Forgot Password
const sendForgotPasswordOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No user registered with this email.' });
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpVerification.deleteMany({ where: { email, purpose: 'FORGOT_PASSWORD' } });
    await prisma.otpVerification.create({
      data: { email, otp, purpose: 'FORGOT_PASSWORD', expiresAt }
    });

    await sendOtpEmail(email, otp, 'FORGOT_PASSWORD');
    return res.status(200).json({ success: true, message: 'Password reset OTP sent to your email.' });
  } catch (error) {
    console.error('Send Forgot OTP Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to send reset OTP.' });
  }
};

// 4. Verify OTP & Set New Password
const resetPasswordWithOtp = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const record = await prisma.otpVerification.findFirst({
      where: { email, purpose: 'FORGOT_PASSWORD', otp },
      orderBy: { createdAt: 'desc' }
    });

    if (!record || new Date() > record.expiresAt) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword }
    });

    await prisma.otpVerification.deleteMany({ where: { email } });

    return res.status(200).json({ success: true, message: 'Password reset successfully. You can now login.' });
  } catch (error) {
    console.error('Reset Password Error:', error);
    return res.status(500).json({ success: false, message: 'Password reset failed.' });
  }
};

module.exports = {
  sendSignupOtp,
  verifySignupAndRegister,
  sendForgotPasswordOtp,
  resetPasswordWithOtp
};