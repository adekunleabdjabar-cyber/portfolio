import { h, clear, safeUrl } from '../utils.js';

export function renderEducation(root, profile) {
  clear(root);
  const e = profile.education || {};
  const achievements = (e.achievements || []).filter(Boolean);
  const certs = (e.certifications || []).filter((c) => c && c.name);
  const meta = [e.department, e.degree].filter(Boolean).join(' · ');

  root.append(
    h('div', { class: 'container' },
      h('div', { class: 'section__head reveal' },
        h('span', { class: 'eyebrow', text: '04 · Education' }),
        h('h2', { class: 'section__title', id: 'education-title', text: 'Education' })
      ),
      e.institution
        ? h('div', { class: 'card edu reveal' },
            h('h3', { class: 'edu__school', text: e.institution }),
            meta ? h('p', { class: 'edu__meta', text: meta }) : null,
            e.level ? h('div', { class: 'edu__chips' }, h('span', { class: 'chip chip--accent', text: `Current level: ${e.level}` })) : null,
            achievements.length ? h('div', { class: 'edu__sub' }, h('h3', { text: 'Academic achievements' }), h('ul', {}, achievements.map((a) => h('li', { text: a })))) : null,
            certs.length
              ? h('div', { class: 'edu__sub' }, h('h3', { text: 'Certifications' }),
                  h('ul', {}, certs.map((c) => {
                    const url = safeUrl(c.url);
                    const label = c.issuer ? `${c.name} – ${c.issuer}` : c.name;
                    return h('li', {}, url ? h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', text: label }) : label);
                  })))
              : null
          )
        : h('div', { class: 'empty', text: 'Education details will appear here once added.' })
    )
  );
}
