import { api } from '/js/services/api.js';
import { h, clear } from '/js/utils.js';
import { toast, field, input, textarea, checkbox, tagInput, imageUploader, lines, pageHeader, errorList } from '../ui.js';

export async function render(root) {
  const p = await api.profile();
  const s = p.socialLinks || {}; const e = p.education || {}; const av = p.availability || {};

  const ta = (v, rows = 3, extra = {}) => { const t = textarea({ rows, ...extra }); t.value = v || ''; return t; };
  const f = {
    name: input({ value: p.name, maxlength: 100 }), title: input({ value: p.title, maxlength: 100 }),
    headline: input({ value: p.headline, maxlength: 150 }), intro: ta(p.intro, 3, { maxlength: 500 }),
    bio: ta((p.biography || []).join('\n\n'), 9), learning: ta(p.learningPhilosophy, 3), career: ta(p.careerObjectives, 3),
    email: input({ type: 'email', value: p.email }), phone: input({ value: p.phone, maxlength: 30 }),
    whatsapp: input({ value: p.whatsapp, maxlength: 30, placeholder: 'e.g. 2348012345678' }), location: input({ value: p.location, maxlength: 100 }),
    resume: input({ type: 'url', value: p.resumeUrl, placeholder: 'https://… link to your CV (PDF)' }),
    github: input({ type: 'url', value: s.github }), linkedin: input({ type: 'url', value: s.linkedin }),
    twitter: input({ type: 'url', value: s.twitter }), website: input({ type: 'url', value: s.website }),
    availText: input({ value: av.text, maxlength: 80 }),
    institution: input({ value: e.institution }), department: input({ value: e.department }), level: input({ value: e.level }),
    degree: input({ value: e.degree, placeholder: 'e.g. B.Eng. Software Engineering (when confirmed)' }),
    achievements: ta((e.achievements || []).join('\n'), 3, { placeholder: 'One per line. Leave empty if none.' }),
    certs: ta((e.certifications || []).map((c) => [c.name, c.issuer, c.url].filter((x, i) => i < 2 || x).join(' | ')).join('\n'), 3, { placeholder: 'Name | Issuer | URL (URL optional), one per line' }),
  };
  const interests = tagInput(p.interests, 'Add an interest, press Enter');
  const available = checkbox('Show availability badge', av.enabled, 'Displays "Available for opportunities" on the home page.');
  const photo = imageUploader({ label: 'Profile photo (optional)', value: p.profileImage });

  const err = h('div', { class: 'form-error', role: 'alert', hidden: true });
  const btn = h('button', { class: 'btn btn--primary', type: 'submit', text: 'Save profile' });
  const parseCerts = () => lines(f.certs.value).map((l) => { const [name, issuer, url] = l.split('|').map((x) => x.trim()); return { name, issuer: issuer || '', url: url || '' }; });

  const form = h('form', { novalidate: true, onsubmit: async (ev) => {
    ev.preventDefault(); err.hidden = true; btn.disabled = true; btn.textContent = 'Saving…';
    try {
      await api.updateProfile({
        name: f.name.value, title: f.title.value, headline: f.headline.value, intro: f.intro.value,
        biography: f.bio.value.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean),
        interests: interests.get(), learningPhilosophy: f.learning.value, careerObjectives: f.career.value,
        email: f.email.value.trim(), phone: f.phone.value, whatsapp: f.whatsapp.value, location: f.location.value, resumeUrl: f.resume.value.trim(),
        profileImage: photo.get(),
        socialLinks: { github: f.github.value.trim(), linkedin: f.linkedin.value.trim(), twitter: f.twitter.value.trim(), website: f.website.value.trim() },
        availability: { enabled: available.get(), text: f.availText.value },
        education: { institution: f.institution.value, department: f.department.value, level: f.level.value, degree: f.degree.value, achievements: lines(f.achievements.value), certifications: parseCerts() },
      });
      photo.commit(); toast('Profile saved');
    } catch (ex) { err.textContent = errorList(ex); err.hidden = false; err.scrollIntoView({ block: 'center' }); } finally { btn.disabled = false; btn.textContent = 'Save profile'; }
  } },
    err,
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Identity' }), h('div', { class: 'form-grid two' },
      field('Full name', f.name), field('Professional title', f.title),
      h('div', { class: 'span-2' }, field('Hero headline', f.headline)),
      h('div', { class: 'span-2' }, field('Hero supporting text', f.intro)),
      h('div', { class: 'span-2' }, photo.el))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'About' }), h('div', { class: 'form-grid' },
      field('Biography', f.bio, 'Separate paragraphs with a blank line.'),
      field('Development interests', interests.el), field('Learning philosophy', f.learning), field('Career objectives', f.career))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Contact and links' }), h('div', { class: 'form-grid two' },
      field('Email', f.email), field('Phone', f.phone), field('WhatsApp number', f.whatsapp, 'Digits with country code.'), field('Location', f.location),
      field('GitHub URL', f.github), field('LinkedIn URL', f.linkedin), field('X / Twitter URL', f.twitter), field('Website URL', f.website),
      h('div', { class: 'span-2' }, field('Resume / CV link', f.resume, 'Shows a Resume button on the home page when filled.')))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Availability' }), h('div', { class: 'form-grid' }, available.el, field('Badge text', f.availText))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Education' }), h('div', { class: 'form-grid two' },
      h('div', { class: 'span-2' }, field('Institution', f.institution)), field('Department', f.department), field('Current level', f.level),
      h('div', { class: 'span-2' }, field('Degree', f.degree, 'Leave empty until confirmed.')),
      h('div', { class: 'span-2' }, field('Academic achievements', f.achievements)),
      h('div', { class: 'span-2' }, field('Certifications', f.certs)))),
    h('div', { class: 'sticky-actions' }, btn));

  clear(root);
  root.append(pageHeader('Profile & Education'), form);
  return () => photo.discard();
}
