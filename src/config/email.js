const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER, // Apna Gmail address
    pass: process.env.EMAIL_PASS  // Gmail ka 16-digit App Password
  }
});

const sendOtpEmail = async (email, otp, purpose) => {
  const subject = purpose === 'SIGNUP' 
    ? 'Verify Your Email - StoreRate Platform' 
    : 'Password Reset OTP - StoreRate Platform';

  const html = `
    <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; max-width: 480px; margin: auto;">
      <h2 style="color: #4f46e5; text-align: center;">StoreRate Verification</h2>
      <p>Your one-time password (OTP) for <b>${purpose === 'SIGNUP' ? 'Account Registration' : 'Password Reset'}</b> is:</p>
      <div style="text-align: center; margin: 24px 0;">
        <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1e293b; background: #f1f5f9; padding: 10px 24px; border-radius: 6px; border: 1px dashed #cbd5e1;">${otp}</span>
      </div>
      <p style="font-size: 12px; color: #64748b; text-align: center;">This OTP is valid for 10 minutes. Do not share it with anyone.</p>
    </div>
  `;

  await transporter.sendMail({
    from: `"StoreRate" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    html
  });
};

module.exports = { sendOtpEmail };