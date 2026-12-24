import { api } from '../services/api.js';
import { h, icon, clear, safeUrl, imgUrl, formatDate, statusClass } from '../utils.js';

const root = () => document.getElementById('modal-root');
let lastFocus = null;
let keyHandler = null;

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function gallery(project) {
  const images = [project.thumbnail, ...(project.screenshots || [])].filter((i) => i && imgUrl(i.url));
  if (!images.length) return null;
  const hero = h('img', { src: imgUrl(images[0].url), alt: images[0].alt || `${project.title} screenshot`, decoding: 'async' });
  const wrap = h('div', { class: 'modal__hero' }, hero);
  if (images.length === 1) return wrap;

  const thumbs = h('div', { class: 'modal__thumbs', role: 'group', 'aria-label': 'Project screenshots' });
  images.forEach((img, i) => {
    const b = h('button', { type: 'button', 'aria-label': `Show image ${i + 1} of ${images.length}`, 'aria-current': i === 0 ? 'true' : 'false' },
      h('img', { src: imgUrl(img.url), alt: '', loading: 'lazy', decoding: 'async' }));
    b.addEventListener('click', () => {
      hero.src = imgUrl(img.url);
      hero.alt = img.alt || `${project.title} screenshot ${i + 1}`;
      [...thumbs.children].forEach((c) => c.setAttribute('aria-current', 'false'));
      b.setAttribute('aria-current', 'true');
    });
    thumbs.append(b);
  });
  return h('div', {}, wrap, h('div', { class: 'modal__gap' }), thumbs);
}

const block = (title, content) => (content ? h('div', { class: 'modal__section' }, h('h3', { text: title }), content) : null);

// Shared by the public modal and the admin preview so both always look identical.
export function buildProjectView(p) {
  const gh = safeUrl(p.githubUrl);
  const live = safeUrl(p.liveUrl);
  const date = formatDate(p.projectDate || p.createdAt);
  return [
    gallery(p),
    h('div', {},
      h('div', { class: 'project-card__meta mb-sm' },
        h('span', { class: `chip ${statusClass(p.status)}`, text: p.status }),
        h('span', { class: 'chip', text: p.category }),
        date ? h('span', { class: 'chip', text: date }) : null),
      h('h2', { class: 'modal__title', id: 'modal-title', text: p.title }),
      h('p', { class: 'modal__lead', text: p.shortDescription })),
    p.description ? block('Overview', h('p', { class: 'modal__text', text: p.description })) : null,
    p.technologies?.length ? block('Tech stack', h('div', { class: 'chips' }, p.technologies.map((t) => h('span', { class: 'chip chip--accent', text: t })))) : null,
    p.features?.length ? block('Key features', h('ul', { class: 'feature-list' }, p.features.map((f) => h('li', { text: f })))) : null,
    p.challenges ? block('Challenges', h('p', { class: 'modal__text', text: p.challenges })) : null,
    p.lessonsLearned ? block('Lessons learned', h('p', { class: 'modal__text', text: p.lessonsLearned })) : null,
    (gh || live) ? h('div', { class: 'modal__actions' },
      live ? h('a', { class: 'btn btn--primary', href: live, target: '_blank', rel: 'noopener noreferrer' }, icon('external'), 'Live demo') : null,
      gh ? h('a', { class: 'btn btn--ghost', href: gh, target: '_blank', rel: 'noopener noreferrer' }, icon('github'), 'View source') : null) : null,
  ].filter(Boolean);
}

// Generic accessible overlay used by the public site and the admin preview.
export function openOverlay(contentNodes, { trigger, onClose, banner } = {}) {
  lastFocus = trigger || document.activeElement;
  const r = root();
  clear(r);
  const doClose = () => closeProjectModal({ onClose });
  const close = h('button', { class: 'modal__close', type: 'button', 'aria-label': 'Close', text: '×', onclick: doClose });
  const body = h('div', { class: 'modal__body' }, ...contentNodes);
  const dialog = h('div', { class: 'modal__dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title', tabindex: '-1' }, close, banner || null, body);
  const overlay = h('div', { class: 'modal', onclick: (e) => { if (e.target === overlay) doClose(); } }, dialog);
  r.append(overlay);
  document.body.style.overflow = 'hidden';
  dialog.focus();

  keyHandler = (e) => {
    if (e.key === 'Escape') { doClose(); return; }
    if (e.key !== 'Tab') return;
    const items = [...dialog.querySelectorAll(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0]; const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  document.addEventListener('keydown', keyHandler);
  return body;
}

export function closeProjectModal({ pushHistory = true, onClose } = {}) {
  const r = root();
  if (!r || !r.firstChild) return;
  clear(r);
  document.body.style.overflow = '';
  document.removeEventListener('keydown', keyHandler);
  if (pushHistory && location.pathname.startsWith('/projects/')) history.pushState({}, '', '/#projects');
  if (onClose) onClose();
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}

export async function openProjectModal(slug, trigger) {
  const body = openOverlay([h('p', { class: 'section__sub', text: 'Loading project…' })], { trigger });
  try {
    const p = await api.project(slug);
    document.title = `${p.title} | ${document.title.split(' | ').pop()}`;
    clear(body);
    body.append(...buildProjectView(p));
  } catch (err) {
    clear(body);
    body.append(h('div', { class: 'empty', text: err.status === 404 ? 'This project could not be found.' : err.message }));
  }
}
