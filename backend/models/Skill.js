const mongoose = require('mongoose');

const CATEGORIES = ['Frontend', 'Backend', 'Database', 'Tools', 'Other'];

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 40 },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    // Short text/emoji or a simple-icons slug (e.g. "mongodb"); optional
    icon: { type: String, default: '', trim: true, maxlength: 60 },
    // Honest, optional label such as "Learning" or "Familiar" (no percentages)
    level: { type: String, enum: ['', 'Learning', 'Familiar', 'Comfortable', 'Proficient'], default: '' },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

skillSchema.index({ category: 1, displayOrder: 1 });
skillSchema.index({ name: 1, category: 1 }, { unique: true });
skillSchema.statics.CATEGORIES = CATEGORIES;

module.exports = mongoose.model('Skill', skillSchema);
