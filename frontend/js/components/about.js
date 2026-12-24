import { h, clear } from '../utils.js';

const panel = (title, text) => (text ? h('div', { class: 'card panel' }, h('h3', { text: title }), h('p', { text })) : null);

export function renderAbout(root, profile) {
  clear(root);
  const bio = (profile.biography || []).filter(Boolean);
  const interests = (profile.interests || []).filter(Boolean);
  root.append(
    h('div', { class: 'container' },
      h('div', { class: 'section__head reveal' },
        h('span', { class: 'eyebrow', text: '01 · About' }),
        h('h2', { class: 'section__title', id: 'about-title', text: 'A little about me' })
      ),
      h('div', { class: 'about__grid reveal' },
        h('div', { class: 'about__bio' }, bio.map((p) => h('p', { text: p }))),
        h('div', { class: 'about__side' },
          interests.length ? h('div', { class: 'card panel' }, h('h3', { text: 'Development interests' }), h('div', { class: 'chips' }, interests.map((i) => h('span', { class: 'chip chip--accent', text: i })))) : null,
          panel('Learning philosophy', profile.learningPhilosophy),
          panel('Career objectives', profile.careerObjectives)
        )
      )
    )
  );
}
