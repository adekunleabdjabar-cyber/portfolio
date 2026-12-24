const sanitizeHtml = require('sanitize-html');

// Strip ALL html from user-supplied text; content is rendered as text on the frontend.
const clean = (value) => (typeof value === 'string' ? sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} }).trim() : value);

const cleanList = (arr) => (Array.isArray(arr) ? arr.map(clean).filter(Boolean) : []);

// Pick only whitelisted keys (prevents mass-assignment)
const pick = (obj, keys) => keys.reduce((acc, k) => (obj && obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc), {});

module.exports = { clean, cleanList, pick };
