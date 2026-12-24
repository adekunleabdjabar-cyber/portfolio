import { api } from '/js/services/api.js';
import { h, clear } from '/js/utils.js';
import { toast, confirmDialog, input, select, pageHeader, errorList } from '../ui.js';

const CATS = ['Frontend', 'Backend', 'Database', 'Tools', 'Other'];
const LEVELS = [['', 'No label'], 'Learning', 'Familiar', 'Comfortable', 'Proficient'];

export async function render(root) {
  const listBox = h('div');

  async function load() {
    const skills = await api.skills();
    clear(listBox);
    if (!skills.length) { listBox.append(h('p', { class: 'empty-row', text: 'No technologies yet.' })); return; }
    const order = CATS.flatMap((c) => skills.filter((s) => s.category === c));

    const persistOrder = async (ids) => { try { await api.reorderSkills(ids); await load(); } catch (e) { toast(e.message, 'err'); } };
    const move = (skill, d) => {
      const group = skills.filter((s) => s.category === skill.category);
      const i = group.findIndex((s) => s._id === skill._id); const j = i + d;
      if (j < 0 || j >= group.length) return;
      [group[i], group[j]] = [group[j], group[i]];
      const ids = CATS.flatMap((c) => (c === skill.category ? group : skills.filter((s) => s.category === c))).map((s) => s._id);
      persistOrder(ids);
    };

    CATS.forEach((cat) => {
      const group = order.filter((s) => s.category === cat);
      if (!group.length) return;
      listBox.append(h('h3', { class: 'cat-title', text: cat }));
      group.forEach((s, i) => {
        const name = input({ value: s.name, maxlength: 40, 'aria-label': `Name of ${s.name}` });
        const category = select(CATS, s.category, { 'aria-label': `Category of ${s.name}` });
        const level = select(LEVELS, s.level || '', { 'aria-label': `Level of ${s.name}` });
        const save = async () => {
          try { await api.updateSkill(s._id, { name: name.value, category: category.value, level: level.value }); toast('Saved'); await load(); }
          catch (e) { toast(errorList(e), 'err'); }
        };
        listBox.append(h('div', { class: 'skill-row' }, name, category, level,
          h('div', { class: 'row' },
            h('button', { class: 'btn--text', type: 'button', disabled: i === 0, 'aria-label': `Move ${s.name} up`, text: '↑', onclick: () => move(s, -1) }),
            h('button', { class: 'btn--text', type: 'button', disabled: i === group.length - 1, 'aria-label': `Move ${s.name} down`, text: '↓', onclick: () => move(s, 1) }),
            h('button', { class: 'btn btn--ghost btn--sm', type: 'button', text: 'Save', onclick: save }),
            h('button', { class: 'btn--text danger', type: 'button', text: 'Delete', onclick: async () => {
              if (!(await confirmDialog(`Remove "${s.name}" from your skills?`))) return;
              try { await api.deleteSkill(s._id); toast('Removed'); await load(); } catch (e) { toast(e.message, 'err'); }
            } }))));
      });
    });
  }

  const newName = input({ placeholder: 'e.g. React', maxlength: 40, 'aria-label': 'New technology name' });
  const newCat = select(CATS, 'Frontend', { 'aria-label': 'New technology category' });
  const newLevel = select(LEVELS, '', { 'aria-label': 'New technology level' });
  const add = async (e) => {
    e.preventDefault();
    if (!newName.value.trim()) { newName.focus(); return; }
    try { await api.createSkill({ name: newName.value, category: newCat.value, level: newLevel.value }); newName.value = ''; toast('Technology added'); await load(); newName.focus(); }
    catch (ex) { toast(errorList(ex), 'err'); }
  };

  root.append(
    pageHeader('Skills'),
    h('form', { class: 'card panel-block', onsubmit: add },
      h('h2', { text: 'Add a technology' }),
      h('div', { class: 'skill-add' }, newName, newCat, newLevel, h('button', { class: 'btn btn--primary', type: 'submit', text: 'Add' })),
      h('p', { class: 'hint', text: 'The optional label is shown beside the name on your site. No percentages, so be honest about where you are.' })),
    h('div', { class: 'card panel-block' }, h('h2', { text: 'Your technologies' }), listBox));
  await load();
  return undefined;
}
