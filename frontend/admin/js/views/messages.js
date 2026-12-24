import { api } from '/js/services/api.js';
import { h, clear } from '/js/utils.js';
import { toast, confirmDialog, pageHeader, pagination } from '../ui.js';

export async function render(root) {
  const box = h('div');
  let page = 1;

  async function load() {
    const res = await api.messages(page);
    clear(box);
    if (!res.data.length) { box.append(h('div', { class: 'card empty-row', text: 'No messages yet.' })); return; }
    res.data.forEach((m) => {
      box.append(h('article', { class: `card msg ${m.read ? '' : 'unread'}` },
        h('div', { class: 'msg__head' }, h('b', { text: m.subject }), h('span', { class: 'msg__meta', text: new Date(m.createdAt).toLocaleString() })),
        h('p', { class: 'msg__meta' }, `${m.name} · `, h('a', { href: `mailto:${m.email}`, text: m.email })),
        h('p', { class: 'msg__body', text: m.message }),
        h('div', { class: 'row' },
          h('a', { class: 'btn btn--ghost btn--sm', href: `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`, text: 'Reply' }),
          h('button', { class: 'btn--text', type: 'button', text: m.read ? 'Mark unread' : 'Mark read', onclick: async () => {
            try { await api.setMessageRead(m._id, !m.read); await load(); } catch (e) { toast(e.message, 'err'); }
          } }),
          h('button', { class: 'btn--text danger', type: 'button', text: 'Delete', onclick: async () => {
            if (!(await confirmDialog('Delete this message permanently?'))) return;
            try { await api.deleteMessage(m._id); toast('Message deleted'); await load(); } catch (e) { toast(e.message, 'err'); }
          } }))));
    });
    box.append(pagination(res.meta, (pg) => { page = pg; load(); }));
  }

  root.append(pageHeader('Messages'), box);
  await load();
  return undefined;
}
