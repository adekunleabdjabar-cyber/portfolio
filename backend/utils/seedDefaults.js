const Skill = require('../models/Skill');
const Profile = require('../models/Profile');
const Settings = require('../models/Settings');

// Technologies listed in the original brief. Only inserted when the collection is empty;
// afterwards everything is managed from the admin dashboard.
const DEFAULT_SKILLS = [
  ['HTML5', 'Frontend'], ['CSS3', 'Frontend'], ['JavaScript', 'Frontend'],
  ['Python', 'Backend'], ['Django', 'Backend'], ['Node.js', 'Backend'], ['Express.js', 'Backend'],
  ['MongoDB', 'Database'],
  ['Git', 'Tools'], ['GitHub', 'Tools'], ['VS Code', 'Tools'], ['REST APIs', 'Tools'],
];

async function seedDefaults() {
  await Profile.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { upsert: true, setDefaultsOnInsert: true });
  await Settings.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { upsert: true, setDefaultsOnInsert: true });
  if ((await Skill.estimatedDocumentCount()) === 0) {
    await Skill.insertMany(DEFAULT_SKILLS.map(([name, category], i) => ({ name, category, displayOrder: i })));
  }
}

module.exports = { seedDefaults };
