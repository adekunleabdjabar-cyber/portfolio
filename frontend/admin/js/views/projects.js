import { api } from '/js/services/api.js';
import { h, clear, formatDate, statusClass } from '/js/utils.js';
import { toast, confirmDialog, pageHeader, select, pagination, errorList } from '../ui.js';

const CATEGORIES = ['Full-Stack Development', 'Frontend Development', 'Backend Development', 'Desktop Applications', 'Business Applications', 'Other'];
const STATUSES = ['Completed', 'In Progress', 'Planned', 'Archived'];
const LIMIT = 50;

export async function render(root) {
  const state = { q: '', status: '', category: '', published: '', sort: 'displayOrder', order: 'asc', page: 1 };
  const listBox = h('div');
  let timer;

  async function load() {
    const res = await api.adminProjects({ ...state, limit: LIMIT });
    const items = res.data; const meta = res.meta;
    const canReorder = state.sort === 'displayOrder' && state.order === 'asc' && !state.q && !state.status && !state.category && state.published === '' && meta.pages === 1;
    clear(listBox);
    if (!items.length) {
      listBox.append(h('div', { class: 'card empty-row', text: (state.q || state.status || state.category || state.published) ? 'No projects match these filters.' : 'No projects yet. Click "New project" to add your first one.' }));
      return;
    }

    const move = async (i, d) => {
      const ids = items.map((p) => p._id); const j = i + d;
      [ids[i], ids[j]] = [ids[j], ids[i]];
      try { await api.reorderProjects(ids); await load(); } catch (e) { toast(e.message, 'err'); }
    };
    const patch = async (p, data, msg) => {
      try { await api.updateProject(p._id, data); toast(msg); await load(); } catch (e) { toast(errorList(e), 'err'); }
    };
    const del = async (p) => {
      if (!(await confirmDialog(`Delete "${p.title}"? This also deletes its images and cannot be undone.`))) return;
      try { await api.deleteProject(p._id); toast('Project deleted'); await load(); } catch (e) { toast(e.message, 'err'); }
    };

    listBox.append(
      h('div', { class: 'card table-wrap' }, h('table', { class: 'table' },
        h('thead', {}, h('tr', {}, ['Project', 'Status', 'Visibility', 'Updated', ''].map((t) => h('th', { text: t })))),
        h('tbody', {}, items.map((p, i) => h('tr', {},
          h('td', { class: 'title-cell' }, h('a', { href: `#/projects/${p._id}`, text: p.title }), h('small', { text: `${p.category}${p.featured ? ' · Featured' : ''}` })),
          h('td', {}, h('span', { class: `chip ${statusClass(p.status)}`, text: p.status })),
          h('td', {}, h('span', { class: `chip ${p.published ? 'chip--success' : ''}`, text: p.published ? 'Published' : 'Draft' })),
          h('td', { class: 'hint', text: formatDate(p.updatedAt) }),
          h('td', { class: 'actions' },
            canReorder ? h('button', { class: 'btn--text', type: 'button', disabled: i === 0, 'aria-label': `Move ${p.title} up`, text: '↑', onclick: () => move(i, -1) }) : null,
            canReorder ? h('button', { class: 'btn--text', type: 'button', disabled: i === items.length - 1, 'aria-label': `Move ${p.title} down`, text: '↓', onclick: () => move(i, 1) }) : null,
            h('button', { class: 'btn--text', type: 'button', text: p.published ? 'Unpublish' : 'Publish', onclick: () => patch(p, { published: !p.published }, p.published ? 'Unpublished' : 'Published') }),
            h('button', { class: 'btn--text', type: 'button', text: p.featured ? 'Unfeature' : 'Feature', onclick: () => patch(p, { featured: !p.featured }, p.featured ? 'Removed from featured' : 'Marked as featured') }),
            p.status !== 'Archived' ? h('button', { class: 'btn--text', type: 'button', text: 'Archive', onclick: () => patch(p, { status: 'Archived' }, 'Project archived') }) : null,
            h('a', { class: 'btn--text', href: `#/projects/${p._id}`, text: 'Edit' }),
            h('button', { class: 'btn--text danger', type: 'button', text: 'Delete', onclick: () => del(p) }))))))),
      pagination(meta, (pg) => { state.page = pg; load(); }),
      h('p', { class: 'hint', text: canReorder ? 'Use the arrows to change the order projects appear in on your site.' : 'Reordering is available when sorted by display order with no filters applied.' })
    );
  }

  const refresh = () => load().catch((e) => { clear(listBox); listBox.append(h('div', { class: 'form-error', text: e.message })); });
  const onFilter = (key) => (e) => { state[key] = e.target.value; state.page = 1; refresh(); };

  root.append(
    pageHeader('Projects', h('a', { class: 'btn btn--primary', href: '#/projects/new', text: 'New project' })),
    h('div', { class: 'filters' },
      h('input', { class: 'field-input', type: 'search', placeholder: 'Search by title…', 'aria-label': 'Search projects', oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => { state.q = e.target.value; state.page = 1; refresh(); }, 250); } }),
      select([['', 'All statuses'], ...STATUSES], '', { 'aria-label': 'Filter by status', onchange: onFilter('status') }),
      select([['', 'All categories'], ...CATEGORIES], '', { 'aria-label': 'Filter by category', onchange: onFilter('category') }),
      select([['', 'Any visibility'], ['true', 'Published'], ['false', 'Draft']], '', { 'aria-label': 'Filter by visibility', onchange: onFilter('published') }),
      select([['displayOrder:asc', 'Sort: display order'], ['updatedAt:desc', 'Sort: recently updated'], ['createdAt:desc', 'Sort: newest'], ['title:asc', 'Sort: title A–Z']], 'displayOrder:asc', {
        'aria-label': 'Sort projects', onchange: (e) => { [state.sort, state.order] = e.target.value.split(':'); state.page = 1; refresh(); } })),
    listBox
  );
  await load();
  return () => clearTimeout(timer);
}
