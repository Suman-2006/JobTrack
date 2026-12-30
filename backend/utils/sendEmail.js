const nodemailer = require('nodemailer');

const SMTP_REQUIRED_KEYS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'];

const getMissingSmtpKeys = () =>
  SMTP_REQUIRED_KEYS.filter((key) => !(process.env[key] || '').trim());

const isSmtpConfigured = () => getMissingSmtpKeys().length === 0;

/**
 * Send an email through SMTP using Nodemailer.
 * Throws a 503 error when SMTP is not configured (never fakes success or logs reset links).
 */
const sendEmail = async ({ to, subject, text, html }) => {
  const missing = getMissingSmtpKeys();
  if (missing.length > 0) {
    const error = new Error(
      `Email service (SMTP) is not configured. Missing in backend/.env: ${missing.join(', ')}.`
    );
    error.statusCode = 503;
    throw error;
  }

  const port = Number(process.env.SMTP_PORT);
  if (Number.isNaN(port) || port <= 0) {
    const error = new Error('SMTP_PORT in backend/.env must be a valid port number.');
    error.statusCode = 503;
    throw error;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST.trim(),
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER.trim(),
      pass: process.env.SMTP_PASS.trim(),
    },
  });

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM.trim(),
    to,
    subject,
    text,
    html,
  });

  return {
    delivered: true,
    messageId: info.messageId,
  };
};

module.exports = {
  sendEmail,
  isSmtpConfigured,
  getMissingSmtpKeys,
};
