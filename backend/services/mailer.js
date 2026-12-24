const nodemailer = require('nodemailer');
const { env } = require('../config/env');

let transporter = null;
if (env.smtpEnabled) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  });
}

// Best-effort notification. The message is already stored in MongoDB before this runs.
async function notifyNewMessage(msg) {
  if (!transporter) return false;
  try {
    await transporter.sendMail({
      from: `"Portfolio" <${env.smtp.user}>`,
      to: env.smtp.to,
      replyTo: msg.email,
      subject: `[Portfolio] ${msg.subject}`,
      text: `From: ${msg.name} <${msg.email}>\n\n${msg.message}`,
    });
    return true;
  } catch (e) {
    console.warn('[mailer] notification failed:', e.message);
    return false;
  }
}

module.exports = { notifyNewMessage };
