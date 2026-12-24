import { h, clear, imgUrl } from '/js/utils.js';
import { api } from '/js/services/api.js';

export function toast(message, type = 'ok') {
  const box = document.getElementById('toasts');
  const t = h('div', { class: `toast toast--${type}`, role: type === 'err' ? 'alert' : 'status', text: message });
  box.append(t);
  setTimeout(() => t.remove(), type === 'err' ? 6000 : 3200);
}

export function confirmDialog(message, { confirmText = 'Delete', danger = true } = {}) {
  return new Promise((resolve) => {
    const prev = document.activeElement;
    const done = (v) => { overlay.remove(); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); resolve(v); };
    const cancelBtn = h('button', { class: 'btn btn--ghost', type: 'button', text: 'Cancel', onclick: () => done(false) });
    const okBtn = h('button', { class: `btn ${danger ? 'btn--danger' : 'btn--primary'}`, type: 'button', text: confirmText, onclick: () => done(true) });
    const dialog = h('div', { class: 'modal__dialog confirm', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Confirm action', tabindex: '-1' },
      h('div', { class: 'modal__body' }, h('p', { text: message }), h('div', { class: 'row-end' }, cancelBtn, okBtn)));
    const overlay = h('div', { class: 'modal', onclick: (e) => { if (e.target === overlay) done(false); } }, dialog);
    const onKey = (e) => {
      if (e.key === 'Escape') done(false);
      if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === cancelBtn ? okBtn : cancelBtn).focus(); }
    };
    document.addEventListener('keydown', onKey);
    document.body.append(overlay);
    cancelBtn.focus();
  });
}

let uid = 0;
export function field(label, control, hint) {
  const id = control.id || `f${++uid}`;
  control.id = id;
  return h('div', { class: 'field' }, h('label', { for: id, text: label }), control, hint ? h('p', { class: 'hint', text: hint }) : null);
}
export const input = (props = {}) => h('input', { class: 'field-input', type: 'text', ...props });
export const textarea = (props = {}) => h('textarea', { class: 'field-input', rows: 4, ...props });
export function select(options, value, props = {}) {
  return h('select', { class: 'field-input', ...props }, options.map((o) => {
    const [v, label] = Array.isArray(o) ? o : [o, o];
    return h('option', { value: v, text: label, selected: v === value });
  }));
}
export function checkbox(label, checked, hint) {
  const cb = h('input', { type: 'checkbox', checked: Boolean(checked) });
  const el = h('label', { class: 'check' }, cb, h('span', {}, label, hint ? h('small', { text: hint }) : null));
  return { el, get: () => cb.checked };
}

// Chip-style multi value input (Enter or comma adds, × removes)
export function tagInput(initial = [], placeholder = 'Type and press Enter') {
  let values = [...initial];
  const list = h('div', { class: 'chips' });
  const inp = h('input', { class: 'field-input', type: 'text', placeholder, 'aria-label': placeholder });
  const draw = () => {
    clear(list);
    values.forEach((v, i) => list.append(h('span', { class: 'chip chip--accent tag' }, v,
      h('button', { type: 'button', 'aria-label': `Remove ${v}`, text: '×', onclick: () => { values.splice(i, 1); draw(); } }))));
  };
  const add = () => {
    inp.value.split(',').map((s) => s.trim()).filter(Boolean).forEach((v) => { if (!values.some((x) => x.toLowerCase() === v.toLowerCase())) values.push(v); });
    inp.value = ''; draw();
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } });
  inp.addEventListener('blur', add);
  draw();
  return { el: h('div', { class: 'taginput' }, list, inp), get: () => { add(); return [...values]; } };
}

export const lines = (text) => String(text || '').split('\n').map((s) => s.trim()).filter(Boolean);

// Image uploader. Tracks files uploaded during this editing session so unsaved ones can be cleaned up.
export function imageUploader({ label, multiple = false, value }) {
  let items = multiple ? [...(value || [])] : (value ? [value] : []);
  const pending = new Set();
  const grid = h('div', { class: 'thumbs' });
  const status = h('p', { class: 'hint', role: 'status' });
  const file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple, class: 'sr-only', 'aria-label': label });
  const btn = h('button', { class: 'btn btn--ghost btn--sm', type: 'button', text: multiple ? 'Add images' : (items.length ? 'Replace image' : 'Upload image'), onclick: () => file.click() });

  const remove = async (i) => {
    const [gone] = items.splice(i, 1);
    if (gone?.publicId && pending.has(gone.publicId)) { pending.delete(gone.publicId); api.deleteUpload(gone.publicId).catch(() => {}); }
    draw();
  };
  const move = (i, d) => { const j = i + d; if (j < 0 || j >= items.length) return; [items[i], items[j]] = [items[j], items[i]]; draw(); };

  function draw() {
    clear(grid);
    if (!multiple) btn.textContent = items.length ? 'Replace image' : 'Upload image';
    items.forEach((it, i) => {
      grid.append(h('figure', { class: 'thumb' },
        h('img', { src: imgUrl(it.url), alt: it.alt || '', loading: 'lazy' }),
        h('figcaption', {},
          multiple ? h('button', { type: 'button', 'aria-label': 'Move earlier', text: '←', onclick: () => move(i, -1) }) : null,
          multiple ? h('button', { type: 'button', 'aria-label': 'Move later', text: '→', onclick: () => move(i, 1) }) : null,
          h('button', { type: 'button', 'aria-label': 'Remove image', text: '✕', onclick: () => remove(i) }))));
    });
  }

  file.addEventListener('change', async () => {
    if (!file.files.length) return;
    const chosen = [...file.files];
    if (chosen.some((f) => f.size > 5 * 1024 * 1024)) { status.textContent = 'Each image must be 5 MB or smaller.'; file.value = ''; return; }
    status.textContent = 'Uploading…'; btn.disabled = true;
    try {
      const saved = await api.upload(chosen);
      saved.forEach((s) => pending.add(s.publicId));
      if (multiple) items.push(...saved);
      else {
        const old = items[0];
        if (old?.publicId && pending.has(old.publicId)) { pending.delete(old.publicId); api.deleteUpload(old.publicId).catch(() => {}); }
        items = [saved[0]];
      }
      status.textContent = '';
      draw();
    } catch (e) { status.textContent = e.message; } finally { btn.disabled = false; file.value = ''; }
  });

  draw();
  return {
    el: h('div', { class: 'uploader' }, h('span', { class: 'label', text: label }), grid, h('div', { class: 'row' }, btn, file), status),
    get: () => (multiple ? [...items] : (items[0] || null)),
    commit: () => pending.clear(),
    discard: () => { pending.forEach((id) => api.deleteUpload(id).catch(() => {})); pending.clear(); },
  };
}

export function errorList(err) {
  return err.errors?.length ? `${err.message}: ${err.errors.map((e) => e.message).join('; ')}` : err.message;
}

export function pageHeader(title, ...actions) {
  return h('div', { class: 'page-head' }, h('h1', { text: title }), h('div', { class: 'row' }, actions));
}

export function pagination(meta, go) {
  if (!meta || meta.pages <= 1) return null;
  return h('div', { class: 'pager' },
    h('button', { class: 'btn btn--ghost btn--sm', type: 'button', disabled: meta.page <= 1, text: 'Previous', onclick: () => go(meta.page - 1) }),
    h('span', { text: `Page ${meta.page} of ${meta.pages}` }),
    h('button', { class: 'btn btn--ghost btn--sm', type: 'button', disabled: meta.page >= meta.pages, text: 'Next', onclick: () => go(meta.page + 1) }));
}
