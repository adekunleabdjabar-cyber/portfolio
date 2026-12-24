const rateLimit = require('express-rate-limit');

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message },
  });

module.exports = {
  apiLimiter: make(15 * 60 * 1000, 300, 'Too many requests, please try again later.'),
  loginLimiter: make(15 * 60 * 1000, 10, 'Too many login attempts. Try again in 15 minutes.'),
  contactLimiter: make(60 * 60 * 1000, 5, 'Too many messages sent. Please try again later.'),
};
