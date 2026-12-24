const { saveImage, deleteImage } = require('../services/storage');
const { ok, fail, asyncHandler } = require('../utils/apiResponse');

exports.upload = asyncHandler(async (req, res) => {
  if (!req.files || !req.files.length) return fail(res, 400, 'No image received');
  const saved = await Promise.all(req.files.map((f) => saveImage(f.buffer)));
  ok(res, saved, 201);
});

// Remove an orphaned upload (e.g. the admin removed it before saving the form).
exports.remove = asyncHandler(async (req, res) => {
  await deleteImage(String(req.body.publicId || ''));
  ok(res, null);
});
