const mongoose = require('mongoose');
const slugify = require('slugify');

const CATEGORIES = [
  'Full-Stack Development',
  'Frontend Development',
  'Backend Development',
  'Desktop Applications',
  'Business Applications',
  'Other',
];
const STATUSES = ['Completed', 'In Progress', 'Planned', 'Archived'];

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, publicId: { type: String }, alt: { type: String, default: '', maxlength: 200 } },
  { _id: false }
);

const urlValidator = {
  validator: (v) => !v || /^https?:\/\/[^\s]+$/i.test(v),
  message: 'Must be a valid http(s) URL',
};

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, unique: true, index: true, lowercase: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, default: '', maxlength: 8000 },
    thumbnail: { type: imageSchema, default: null },
    screenshots: { type: [imageSchema], default: [] },
    technologies: { type: [{ type: String, trim: true, maxlength: 40 }], default: [] },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    status: { type: String, enum: STATUSES, default: 'In Progress' },
    githubUrl: { type: String, default: '', validate: urlValidator },
    liveUrl: { type: String, default: '', validate: urlValidator },
    features: { type: [{ type: String, trim: true, maxlength: 300 }], default: [] },
    challenges: { type: String, default: '', maxlength: 4000 },
    lessonsLearned: { type: String, default: '', maxlength: 4000 },
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
    // Optional date the project was actually built (falls back to createdAt on the site)
    projectDate: { type: Date },
  },
  { timestamps: true }
);

projectSchema.index({ published: 1, displayOrder: 1 });
projectSchema.index({ title: 'text', shortDescription: 'text', technologies: 'text' });

async function uniqueSlug(Model, base, excludeId) {
  const root = slugify(base, { lower: true, strict: true }) || 'project';
  let slug = root;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await Model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    n += 1;
    slug = `${root}-${n}`;
  }
  return slug;
}

projectSchema.pre('validate', async function setSlug() {
  if (!this.slug) {
    this.slug = await uniqueSlug(this.constructor, this.title, this._id);
  }
});

projectSchema.statics.CATEGORIES = CATEGORIES;
projectSchema.statics.STATUSES = STATUSES;
projectSchema.statics.uniqueSlug = function (base, excludeId) {
  return uniqueSlug(this, base, excludeId);
};

module.exports = mongoose.model('Project', projectSchema);
