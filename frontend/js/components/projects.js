import { h, clear, imgUrl, statusClass } from '../utils.js';
import { openProjectModal } from './modal.js';

function card(p) {
  const thumb = imgUrl(p.thumbnail?.url);
  const open = (e) => {
    history.pushState({}, '', `/projects/${p.slug}`);
    openProjectModal(p.slug, e.currentTarget);
  };
  return h('li', {},
    h('button', { class: 'card project-card reveal', type: 'button', onclick: open, 'aria-label': `View details: ${p.title}` },
      h('div', { class: 'project-card__media' },
        thumb ? h('img', { src: thumb, alt: p.thumbnail.alt || '', loading: 'lazy', decoding: 'async', width: 640, height: 400 }) : h('span', { text: '</>' })),
      h('div', { class: 'project-card__body' },
        h('div', { class: 'project-card__meta' },
          h('span', { class: `chip ${statusClass(p.status)}`, text: p.status }),
          h('span', { class: 'chip', text: p.category })),
        h('h3', { text: p.title }),
        h('p', { text: p.shortDescription }),
        p.technologies?.length
          ? h('div', { class: 'chips project-card__tech' },
              p.technologies.slice(0, 4).map((t) => h('span', { class: 'chip chip--accent', text: t })),
              p.technologies.length > 4 ? h('span', { class: 'chip', text: `+${p.technologies.length - 4}` }) : null)
          : null)));
}

const grid = (list) => h('ul', { class: 'project-grid' }, list.map(card));

export function renderProjects(root, projects) {
  clear(root);
  const container = h('div', { class: 'container' },
    h('div', { class: 'section__head reveal' },
      h('span', { class: 'eyebrow', text: '03 · Projects' }),
      h('h2', { class: 'section__title', id: 'projects-title', text: 'Things I have built' }),
      h('p', { class: 'section__sub', text: 'Selected work, including what I am currently building.' })));
  root.append(container);

  if (!projects.length) {
    container.append(h('div', { class: 'empty', text: 'Projects are on the way. Check back soon.' }));
    return;
  }

  const featured = projects.filter((p) => p.featured);
  const content = h('div');
  container.append(content);
  let showAll = featured.length === 0;
  const state = { q: '', category: '', tech: '' };

  function draw() {
    clear(content);
    if (!showAll) {
      content.append(
        h('h3', { class: 'subhead', text: 'Featured projects' }),
        grid(featured),
        projects.length > featured.length
          ? h('div', { class: 'projects__more' }, h('button', { class: 'btn btn--ghost', type: 'button', onclick: () => { showAll = true; draw(); }, text: `View all projects (${projects.length})` }))
          : null);
      return;
    }

    const categories = [...new Set(projects.map((p) => p.category))].sort();
    const techs = [...new Set(projects.flatMap((p) => p.technologies || []))].sort((a, b) => a.localeCompare(b));
    const results = h('div');
    const select = (label, key, opts, allLabel) =>
      h('select', { class: 'field-input', 'aria-label': label, onchange: (e) => { state[key] = e.target.value; update(); } },
        h('option', { value: '', text: allLabel }), opts.map((o) => h('option', { value: o, text: o, selected: state[key] === o })));

    const update = () => {
      const q = state.q.trim().toLowerCase();
      const list = projects.filter((p) =>
        (!state.category || p.category === state.category) &&
        (!state.tech || (p.technologies || []).includes(state.tech)) &&
        (!q || [p.title, p.shortDescription, ...(p.technologies || [])].join(' ').toLowerCase().includes(q)));
      clear(results);
      results.append(
        h('p', { class: 'sr-only', 'aria-live': 'polite', text: `${list.length} projects shown` }),
        list.length ? grid(list) : h('div', { class: 'empty', text: 'No projects match your filters.' }));
    };

    content.append(
      featured.length ? h('div', { class: 'projects__more projects__back' }, h('button', { class: 'btn btn--ghost', type: 'button', onclick: () => { showAll = false; draw(); }, text: '← Back to featured' })) : null,
      h('div', { class: 'toolbar' },
        h('input', { class: 'field-input', type: 'search', placeholder: 'Search projects…', 'aria-label': 'Search projects', value: state.q, oninput: (e) => { state.q = e.target.value; update(); } }),
        select('Filter by category', 'category', categories, 'All categories'),
        select('Filter by technology', 'tech', techs, 'All technologies')),
      results);
    update();
  }
  draw();
}
