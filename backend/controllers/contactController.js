const Message = require('../models/Message');
const { notifyNewMessage } = require('../services/mailer');
const { ok, fail, asyncHandler } = require('../utils/apiResponse');
const { clean } = require('../utils/sanitize');

// Public: store the message first; only report success once it is persisted.
exports.submit = asyncHandler(async (req, res) => {
  // Honeypot: real users never fill the hidden "website" field. Pretend success to bots, store nothing.
  if (req.body.website) return ok(res, null, 201, { message: 'Message sent' });

  // Timing check: forms submitted in under 2 seconds are almost certainly bots.
  const elapsed = Date.now() - Number(req.body.startedAt || 0);
  if (!req.body.startedAt || elapsed < 2000) return fail(res, 400, 'Please take a moment to review your message and try again.');

  const msg = await Message.create({
    name: clean(req.body.name),
    email: clean(req.body.email),
    subject: clean(req.body.subject),
    message: clean(req.body.message),
    ip: req.ip,
  });
  notifyNewMessage(msg); // fire-and-forget; stored message is the source of truth
  return ok(res, null, 201, { message: 'Message sent' });
});

exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 20;
  const [items, total] = await Promise.all([
    Message.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Message.countDocuments(),
  ]);
  ok(res, items, 200, { meta: { page, limit, total, pages: Math.ceil(total / limit) || 1 } });
});

exports.setRead = asyncHandler(async (req, res) => {
  const m = await Message.findByIdAndUpdate(req.params.id, { read: Boolean(req.body.read) }, { returnDocument: 'after' });
  if (!m) return fail(res, 404, 'Message not found');
  return ok(res, m);
});

exports.remove = asyncHandler(async (req, res) => {
  const m = await Message.findByIdAndDelete(req.params.id);
  if (!m) return fail(res, 404, 'Message not found');
  return ok(res, null, 200, { message: 'Message deleted' });
});
