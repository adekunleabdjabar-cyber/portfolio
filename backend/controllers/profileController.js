const Profile = require('../models/Profile');
const Settings = require('../models/Settings');
const Skill = require('../models/Skill');
const Project = require('../models/Project');
const Message = require('../models/Message');
const { deleteImage } = require('../services/storage');
const { ok, fail, asyncHandler } = require('../utils/apiResponse');
const { clean, cleanList } = require('../utils/sanitize');

const getProfile = async () => Profile.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
const getSettings = async () => Settings.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });

const isUrl = (v) => !v || /^https?:\/\/[^\s]+$/i.test(v);

exports.getProfile = asyncHandler(async (req, res) => ok(res, await getProfile()));

exports.updateProfile = asyncHandler(async (req, res) => {
  const b = req.body;
  const profile = await getProfile();
  const text = ['name', 'title', 'headline', 'intro', 'learningPhilosophy', 'careerObjectives', 'email', 'phone', 'whatsapp', 'location', 'resumeUrl'];
  text.forEach((k) => { if (b[k] !== undefined) profile[k] = clean(b[k]); });
  if (b.biography !== undefined) profile.biography = cleanList(b.biography);
  if (b.interests !== undefined) profile.interests = cleanList(b.interests);

  if (b.socialLinks) {
    for (const k of ['github', 'linkedin', 'twitter', 'website']) {
      if (b.socialLinks[k] !== undefined) {
        const v = clean(b.socialLinks[k]);
        if (!isUrl(v)) return fail(res, 422, `Invalid URL for ${k}`);
        profile.socialLinks[k] = v;
      }
    }
  }
  if (b.availability) {
    if (b.availability.enabled !== undefined) profile.availability.enabled = Boolean(b.availability.enabled);
    if (b.availability.text !== undefined) profile.availability.text = clean(b.availability.text);
  }
  if (b.education) {
    const e = b.education;
    ['institution', 'department', 'level', 'degree'].forEach((k) => { if (e[k] !== undefined) profile.education[k] = clean(e[k]); });
    if (e.achievements !== undefined) profile.education.achievements = cleanList(e.achievements);
    if (e.certifications !== undefined) {
      profile.education.certifications = e.certifications
        .map((c) => ({ name: clean(c.name), issuer: clean(c.issuer || ''), url: isUrl(c.url) ? clean(c.url || '') : '' }))
        .filter((c) => c.name);
    }
  }
  if (b.profileImage !== undefined) {
    const old = profile.profileImage;
    profile.profileImage = b.profileImage && b.profileImage.url ? { url: clean(b.profileImage.url), publicId: clean(b.profileImage.publicId || '') } : null;
    if (old && old.publicId && old.publicId !== profile.profileImage?.publicId) await deleteImage(old.publicId);
  }
  await profile.save();
  ok(res, profile);
});

exports.getSettings = asyncHandler(async (req, res) => ok(res, await getSettings()));

exports.updateSettings = asyncHandler(async (req, res) => {
  const b = req.body;
  const s = await getSettings();
  if (b.siteName !== undefined) s.siteName = clean(b.siteName);
  if (b.initials !== undefined) s.initials = clean(b.initials).slice(0, 4).toUpperCase();
  if (b.showPlannedProjects !== undefined) s.showPlannedProjects = Boolean(b.showPlannedProjects);
  if (b.showArchivedProjects !== undefined) s.showArchivedProjects = Boolean(b.showArchivedProjects);
  if (b.seo) {
    if (b.seo.title !== undefined) s.seo.title = clean(b.seo.title);
    if (b.seo.description !== undefined) s.seo.description = clean(b.seo.description);
    if (b.seo.keywords !== undefined) s.seo.keywords = cleanList(b.seo.keywords);
    if (b.seo.ogImage !== undefined) s.seo.ogImage = clean(b.seo.ogImage);
  }
  await s.save();
  ok(res, s);
});

exports.stats = asyncHandler(async (req, res) => {
  const [total, published, inProgress, drafts, skills, unread, recent] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ published: true }),
    Project.countDocuments({ status: 'In Progress' }),
    Project.countDocuments({ published: false }),
    Skill.countDocuments(),
    Message.countDocuments({ read: false }),
    Project.find().sort({ updatedAt: -1 }).limit(5).select('title slug status published updatedAt'),
  ]);
  ok(res, { total, published, inProgress, drafts, skills, unreadMessages: unread, recent });
});
