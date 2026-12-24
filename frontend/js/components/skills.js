import { h, clear } from '../utils.js';

const ORDER = ['Frontend', 'Backend', 'Database', 'Tools', 'Other'];

export function renderSkills(root, skills) {
  clear(root);
  const groups = ORDER.map((cat) => [cat, skills.filter((s) => s.category === cat)]).filter(([, list]) => list.length);
  root.append(
    h('div', { class: 'container' },
      h('div', { class: 'section__head reveal' },
        h('span', { class: 'eyebrow', text: '02 · Skills' }),
        h('h2', { class: 'section__title', id: 'skills-title', text: 'Technologies I work with' })
      ),
      groups.length
        ? h('div', { class: 'skills__grid' }, groups.map(([cat, list]) =>
            h('div', { class: 'card skill-group reveal' },
              h('h3', { text: cat }),
              h('ul', { class: 'skill-list' }, list.map((s) =>
                h('li', { class: 'skill' }, s.name, s.level ? h('small', { text: s.level }) : null))))))
        : h('div', { class: 'empty', text: 'Skills will appear here once added.' })
    )
  );
}
