const nodemailer = require('nodemailer');

const getTransporter = (override = null) => {
  const host = override?.host || process.env.SMTP_HOST;
  const port = Number(override?.port || process.env.SMTP_PORT || 587);
  const user = override?.user || process.env.SMTP_USER;
  const pass = override?.pass || process.env.SMTP_PASS;
  const secure = override?.secure !== undefined
    ? Boolean(override.secure)
    : process.env.SMTP_SECURE === 'true';

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass }
  });
};

const sendEmail = async ({ to, subject, html, text }, override = null) => {
  try {
    const transporter = getTransporter(override);
    if (!transporter || !to) {
      return { sent: false, reason: 'SMTP not configured' };
    }
    const from = override?.from || process.env.SMTP_FROM || process.env.SMTP_USER;
    const info = await transporter.sendMail({ from, to, subject, html, text });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.warn(`Email delivery skipped: ${err.message}`);
    return { sent: false, reason: err.message };
  }
};

module.exports = { sendEmail };
