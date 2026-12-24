const mongoose = require('mongoose');

const urlField = { type: String, default: '', trim: true, maxlength: 300 };

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, default: '', trim: true, maxlength: 150 },
    department: { type: String, default: '', trim: true, maxlength: 150 },
    level: { type: String, default: '', trim: true, maxlength: 60 },
    degree: { type: String, default: '', trim: true, maxlength: 150 },
    achievements: { type: [{ type: String, trim: true, maxlength: 300 }], default: [] },
    certifications: {
      type: [{ name: { type: String, trim: true, maxlength: 150 }, issuer: { type: String, trim: true, maxlength: 150 }, url: urlField }],
      default: [],
    },
  },
  { _id: false }
);

// Single-document collection (enforced via a fixed key).
const profileSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true, immutable: true },
    name: { type: String, default: 'Your Name', trim: true, maxlength: 100 },
    title: { type: String, default: 'Full-Stack Web Developer', trim: true, maxlength: 100 },
    headline: { type: String, default: 'Building practical solutions through code.', trim: true, maxlength: 150 },
    intro: {
      type: String,
      default:
        'I build web applications and practical software solutions using modern web technologies, with an interest in backend development, database systems and creating useful digital experiences.',
      trim: true,
      maxlength: 500,
    },
    biography: {
      type: [{ type: String, trim: true, maxlength: 2000 }],
      default: ['Add your biography from the admin dashboard (Profile).'],
    },
    interests: { type: [{ type: String, trim: true, maxlength: 80 }], default: [] },
    learningPhilosophy: { type: String, default: '', trim: true, maxlength: 1500 },
    careerObjectives: { type: String, default: '', trim: true, maxlength: 1500 },
    email: { type: String, default: '', trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, default: '', trim: true, maxlength: 30 },
    whatsapp: { type: String, default: '', trim: true, maxlength: 30 },
    location: { type: String, default: '', trim: true, maxlength: 100 },
    profileImage: { type: { url: String, publicId: String }, default: null },
    resumeUrl: urlField,
    education: { type: educationSchema, default: () => ({
      institution: 'Federal University of Technology, Akure (FUTA)',
      department: 'Software Engineering',
      level: '100 Level',
      degree: '',
    }) },
    socialLinks: {
      github: urlField,
      linkedin: urlField,
      twitter: urlField,
      website: urlField,
    },
    availability: {
      enabled: { type: Boolean, default: false },
      text: { type: String, default: 'Available for opportunities', trim: true, maxlength: 80 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Profile', profileSchema);
