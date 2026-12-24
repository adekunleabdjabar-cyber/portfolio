import { api } from '/js/services/api.js';
import { h, clear, formatDate, statusClass } from '/js/utils.js';
import { pageHeader } from '../ui.js';

export async function render(root, { navigate }) {
  const s = await api.stats();
  clear(root);
  const stat = (n, label) => h('div', { class: 'card stat' }, h('b', { text: String(n) }), h('span', { text: label }));
  root.append(
    pageHeader('Dashboard', h('a', { class: 'btn btn--primary', href: '#/projects/new', text: 'New project' })),
    h('div', { class: 'stats' },
      stat(s.total, 'Total projects'), stat(s.published, 'Published'), stat(s.inProgress, 'In progress'),
      stat(s.drafts, 'Drafts (unpublished)'), stat(s.skills, 'Technologies'), stat(s.unreadMessages, 'Unread messages')),
    h('div', { class: 'card panel-block' },
      h('h2', { text: 'Recent project updates' }),
      s.recent.length
        ? h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
            h('tbody', {}, s.recent.map((p) => h('tr', {},
              h('td', { class: 'title-cell' }, h('a', { href: `#/projects/${p._id}`, text: p.title })),
              h('td', {}, h('span', { class: `chip ${statusClass(p.status)}`, text: p.status })),
              h('td', {}, h('span', { class: 'chip', text: p.published ? 'Published' : 'Draft' })),
              h('td', { class: 'hint', text: formatDate(p.updatedAt) }))))))
        : h('p', { class: 'empty-row', text: 'No projects yet. Add your first one to get started.' }))
  );
  return undefined;
}
