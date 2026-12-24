import { api } from '../services/api.js';
import { h, icon, clear, safeUrl } from '../utils.js';

function linkCard(iconName, label, value, href, external = true) {
  return h('a', { class: 'card contact__link', href, ...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {}) },
    icon(iconName), h('div', {}, h('small', { text: label }), h('span', { text: value })));
}

function field(id, label, control) {
  return h('div', { class: 'field', dataset: { field: id } },
    h('label', { for: id, text: label }), control, h('p', { class: 'error', id: `${id}-err`, role: 'alert' }));
}

export function renderContact(root, profile) {
  clear(root);
  const s = profile.socialLinks || {};
  const wa = (profile.whatsapp || '').replace(/\D/g, '');
  const links = [
    profile.email ? linkCard('mail', 'Email', profile.email, `mailto:${profile.email}`, false) : null,
    safeUrl(s.github) ? linkCard('github', 'GitHub', s.github.replace(/^https?:\/\//, ''), s.github) : null,
    safeUrl(s.linkedin) ? linkCard('linkedin', 'LinkedIn', s.linkedin.replace(/^https?:\/\//, ''), s.linkedin) : null,
    wa ? linkCard('whatsapp', 'WhatsApp', `+${wa}`, `https://wa.me/${wa}`) : null,
    safeUrl(s.twitter) ? linkCard('twitter', 'X / Twitter', s.twitter.replace(/^https?:\/\//, ''), s.twitter) : null,
    safeUrl(s.website) ? linkCard('link', 'Website', s.website.replace(/^https?:\/\//, ''), s.website) : null,
  ].filter(Boolean);

  const inputs = {
    name: h('input', { class: 'field-input', id: 'c-name', name: 'name', type: 'text', autocomplete: 'name', required: true, maxlength: 100 }),
    email: h('input', { class: 'field-input', id: 'c-email', name: 'email', type: 'email', autocomplete: 'email', required: true, maxlength: 254 }),
    subject: h('input', { class: 'field-input', id: 'c-subject', name: 'subject', type: 'text', required: true, maxlength: 150 }),
    message: h('textarea', { class: 'field-input', id: 'c-message', name: 'message', required: true, maxlength: 5000 }),
  };
  const honeypot = h('input', { class: 'field-input', type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off' });
  const status = h('div', { class: 'form__status', role: 'status', hidden: true });
  const submit = h('button', { class: 'btn btn--primary', type: 'submit', text: 'Send message' });
  const startedAt = Date.now();

  const form = h('form', { class: 'card form', novalidate: true, 'aria-label': 'Contact form' },
    h('div', { class: 'form__row' }, field('c-name', 'Name', inputs.name), field('c-email', 'Email', inputs.email)),
    field('c-subject', 'Subject', inputs.subject),
    field('c-message', 'Message', inputs.message),
    h('div', { class: 'hp', 'aria-hidden': 'true' }, h('label', { text: 'Leave this field empty' }), honeypot),
    status,
    h('div', {}, submit));

  const rules = {
    name: (v) => (v.trim().length < 2 ? 'Please enter your name (at least 2 characters).' : ''),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Please enter a valid email address.'),
    subject: (v) => (v.trim().length < 3 ? 'Please add a subject (at least 3 characters).' : ''),
    message: (v) => (v.trim().length < 10 ? 'Your message should be at least 10 characters.' : ''),
  };
  const setError = (key, msg) => {
    const wrap = inputs[key].closest('.field');
    wrap.classList.toggle('has-error', Boolean(msg));
    wrap.querySelector('.error').textContent = msg || '';
    inputs[key].setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  Object.keys(inputs).forEach((k) => inputs[k].addEventListener('blur', () => setError(k, rules[k](inputs[k].value))));

  const show = (type, text) => { status.hidden = false; status.className = `form__status form__status--${type}`; status.textContent = text; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.hidden = true;
    let invalid = null;
    Object.keys(inputs).forEach((k) => { const m = rules[k](inputs[k].value); setError(k, m); if (m && !invalid) invalid = inputs[k]; });
    if (invalid) { invalid.focus(); return; }

    submit.disabled = true; submit.textContent = 'Sending…';
    try {
      await api.contact({
        name: inputs.name.value, email: inputs.email.value, subject: inputs.subject.value,
        message: inputs.message.value, website: honeypot.value, startedAt,
      });
      form.reset();
      show('ok', 'Thank you. Your message has been delivered and I will get back to you soon.');
    } catch (err) {
      if (err.errors?.length) err.errors.forEach((x) => inputs[x.field] && setError(x.field, x.message));
      show('err', err.message || 'Your message could not be sent. Please try again.');
    } finally {
      submit.disabled = false; submit.textContent = 'Send message';
    }
  });

  root.append(
    h('div', { class: 'container' },
      h('div', { class: 'section__head reveal' },
        h('span', { class: 'eyebrow', text: '05 · Contact' }),
        h('h2', { class: 'section__title', id: 'contact-title', text: "Let's work together" }),
        h('p', { class: 'section__sub', text: 'Have a project or opportunity in mind? Send a message and I will respond as soon as I can.' })),
      h('div', { class: 'contact__grid reveal' },
        h('div', { class: 'contact__links' }, links),
        form)));
}
