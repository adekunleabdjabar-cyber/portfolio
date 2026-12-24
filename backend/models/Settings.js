const mongoose = require('mongoose');

// Single-document collection (fixed key).
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true, immutable: true },
    siteName: { type: String, default: 'My Portfolio', trim: true, maxlength: 80 },
    initials: { type: String, default: 'YN', trim: true, maxlength: 4 },
    // Visibility rules for the public portfolio
    showPlannedProjects: { type: Boolean, default: false },
    showArchivedProjects: { type: Boolean, default: false },
    seo: {
      title: { type: String, default: 'Full-Stack Web Developer Portfolio', trim: true, maxlength: 70 },
      description: {
        type: String,
        default: 'Portfolio of a full-stack web developer building practical web applications with JavaScript, Node.js and MongoDB.',
        trim: true,
        maxlength: 170,
      },
      keywords: { type: [{ type: String, trim: true, maxlength: 40 }], default: [] },
      ogImage: { type: String, default: '', trim: true, maxlength: 300 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
