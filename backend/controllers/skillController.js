const Skill = require('../models/Skill');
const { ok, fail, asyncHandler } = require('../utils/apiResponse');
const { clean, pick } = require('../utils/sanitize');

const FIELDS = ['name', 'category', 'icon', 'level'];
const normalise = (body) => {
  const d = pick(body, FIELDS);
  Object.keys(d).forEach((k) => { d[k] = clean(d[k]); });
  return d;
};

exports.list = asyncHandler(async (req, res) => ok(res, await Skill.find().sort({ category: 1, displayOrder: 1, name: 1 })));

exports.create = asyncHandler(async (req, res) => {
  const last = await Skill.findOne({ category: req.body.category }).sort({ displayOrder: -1 });
  const skill = await Skill.create({ ...normalise(req.body), displayOrder: last ? last.displayOrder + 1 : 0 });
  ok(res, skill, 201);
});

exports.update = asyncHandler(async (req, res) => {
  const skill = await Skill.findByIdAndUpdate(req.params.id, normalise(req.body), { returnDocument: 'after', runValidators: true });
  if (!skill) return fail(res, 404, 'Skill not found');
  return ok(res, skill);
});

exports.remove = asyncHandler(async (req, res) => {
  const skill = await Skill.findByIdAndDelete(req.params.id);
  if (!skill) return fail(res, 404, 'Skill not found');
  return ok(res, null, 200, { message: 'Skill deleted' });
});

exports.reorder = asyncHandler(async (req, res) => {
  await Skill.bulkWrite(req.body.ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { $set: { displayOrder: i } } } })));
  ok(res, null, 200, { message: 'Order saved' });
});
