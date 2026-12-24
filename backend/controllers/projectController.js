const Project = require('../models/Project');
const Settings = require('../models/Settings');
const { deleteImage } = require('../services/storage');
const { ok, fail, asyncHandler } = require('../utils/apiResponse');
const { clean, cleanList, pick } = require('../utils/sanitize');

const FIELDS = [
  'title', 'shortDescription', 'description', 'technologies', 'category', 'status', 'githubUrl', 'liveUrl',
  'features', 'challenges', 'lessonsLearned', 'featured', 'published', 'projectDate', 'thumbnail', 'screenshots', 'slug',
];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function normalise(body) {
  const data = pick(body, FIELDS);
  ['title', 'shortDescription', 'description', 'challenges', 'lessonsLearned', 'githubUrl', 'liveUrl', 'category', 'status'].forEach((k) => {
    if (data[k] !== undefined) data[k] = clean(data[k]);
  });
  if (data.technologies) data.technologies = [...new Set(cleanList(data.technologies))];
  if (data.features) data.features = cleanList(data.features);
  const img = (i) => (i && typeof i.url === 'string' ? { url: clean(i.url), publicId: clean(i.publicId || ''), alt: clean(i.alt || '') } : null);
  if (data.thumbnail !== undefined) data.thumbnail = img(data.thumbnail);
  if (data.screenshots) data.screenshots = data.screenshots.map(img).filter(Boolean);
  if (data.projectDate === '' || data.projectDate === null) data.projectDate = undefined;
  return data;
}

// ---------- Public ----------
async function visibleStatuses() {
  const s = (await Settings.findOne({ key: 'main' })) || {};
  const statuses = ['Completed', 'In Progress'];
  if (s.showPlannedProjects) statuses.push('Planned');
  if (s.showArchivedProjects) statuses.push('Archived');
  return statuses;
}

exports.listPublic = asyncHandler(async (req, res) => {
  const { q, category, technology, featured } = req.query;
  const filter = { published: true, status: { $in: await visibleStatuses() } };
  if (category) filter.category = String(category);
  if (technology) filter.technologies = new RegExp(`^${escapeRegex(String(technology))}$`, 'i');
  if (featured === 'true') filter.featured = true;
  if (q) {
    const rx = new RegExp(escapeRegex(String(q).slice(0, 60)), 'i');
    filter.$or = [{ title: rx }, { shortDescription: rx }, { technologies: rx }];
  }
  const projects = await Project.find(filter).sort({ displayOrder: 1, createdAt: -1 }).select('-description -challenges -lessonsLearned -screenshots');
  ok(res, projects);
});

exports.getPublic = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ slug: String(req.params.slug).toLowerCase(), published: true, status: { $in: await visibleStatuses() } });
  if (!project) return fail(res, 404, 'Project not found');
  return ok(res, project);
});

// ---------- Admin ----------
exports.listAdmin = asyncHandler(async (req, res) => {
  const { q, status, category, published, sort = 'displayOrder', order = 'asc' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};
  if (status) filter.status = String(status);
  if (category) filter.category = String(category);
  if (published === 'true' || published === 'false') filter.published = published === 'true';
  if (q) filter.title = new RegExp(escapeRegex(String(q).slice(0, 60)), 'i');
  const sortField = ['displayOrder', 'title', 'createdAt', 'updatedAt', 'status'].includes(sort) ? sort : 'displayOrder';
  const [items, total] = await Promise.all([
    Project.find(filter).sort({ [sortField]: order === 'desc' ? -1 : 1 }).skip((page - 1) * limit).limit(limit),
    Project.countDocuments(filter),
  ]);
  ok(res, items, 200, { meta: { page, limit, total, pages: Math.ceil(total / limit) || 1 } });
});

exports.getAdmin = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return fail(res, 404, 'Project not found');
  return ok(res, project);
});

exports.create = asyncHandler(async (req, res) => {
  const data = normalise(req.body);
  delete data.slug;
  const last = await Project.findOne().sort({ displayOrder: -1 }).select('displayOrder');
  data.displayOrder = last ? last.displayOrder + 1 : 0;
  const project = await Project.create(data);
  ok(res, project, 201);
});

exports.update = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return fail(res, 404, 'Project not found');
  const data = normalise(req.body);

  if (data.slug !== undefined) {
    data.slug = data.slug ? await Project.uniqueSlug(data.slug, project._id) : project.slug;
  }
  const before = [project.thumbnail, ...project.screenshots].filter(Boolean).map((i) => i.publicId).filter(Boolean);

  project.set(data);
  await project.save();

  // Delete stored files for images that are no longer referenced after this edit
  const after = new Set([project.thumbnail, ...project.screenshots].filter(Boolean).map((i) => i.publicId));
  await Promise.all(before.filter((id) => !after.has(id)).map(deleteImage));
  ok(res, project);
});

exports.remove = asyncHandler(async (req, res) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) return fail(res, 404, 'Project not found');
  await Promise.all([project.thumbnail, ...project.screenshots].filter(Boolean).map((i) => deleteImage(i.publicId)));
  return ok(res, null, 200, { message: 'Project deleted' });
});

exports.reorder = asyncHandler(async (req, res) => {
  const ids = req.body.ids;
  await Project.bulkWrite(ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { $set: { displayOrder: index } } } })));
  ok(res, null, 200, { message: 'Order saved' });
});
