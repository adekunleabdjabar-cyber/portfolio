import { api } from '/js/services/api.js';
import { h, clear } from '/js/utils.js';
import { toast } from './ui.js';
import * as dashboard from './views/dashboard.js';
import * as projects from './views/projects.js';
import * as projectForm from './views/projectForm.js';
import * as skills from './views/skills.js';
import * as profile from './views/profile.js';
import * as settings from './views/settings.js';
import * as messages from './views/messages.js';
import * as account from './views/account.js';

const app = document.getElementById('app');
let cleanup = null;
let current = null; // logged-in admin

const NAV = [
  ['dashboard', 'Dashboard'], ['projects', 'Projects'], ['skills', 'Skills'], ['profile', 'Profile & Education'],
  ['settings', 'Website settings'], ['messages', 'Messages'], ['account', 'Account'],
];

export const navigate = (hash) => { if (location.hash === `#${hash}`) route(); else location.hash = hash; };

function loginView() {
  clear(app);
  const err = h('div', { class: 'form-error', role: 'alert', hidden: true });
  const user = h('input', { class: 'field-input', id: 'u', type: 'text', autocomplete: 'username', required: true });
  const pass = h('input', { class: 'field-input', id: 'p', type: 'password', autocomplete: 'current-password', required: true });
  const btn = h('button', { class: 'btn btn--primary', type: 'submit', text: 'Sign in' });
  const form = h('form', { class: 'card login__card', onsubmit: async (e) => {
    e.preventDefault(); err.hidden = true; btn.disabled = true; btn.textContent = 'Signing in…';
    try {
      current = await api.login(user.value, pass.value);
      route();
    } catch (ex) { err.textContent = ex.message; err.hidden = false; pass.value = ''; pass.focus(); } finally { btn.disabled = false; btn.textContent = 'Sign in'; }
  } },
    h('h1', { text: 'Admin sign in' }),
    h('p', { text: 'Manage your portfolio content.' }),
    err,
    h('div', { class: 'field' }, h('label', { for: 'u', text: 'Username or email' }), user),
    h('div', { class: 'field' }, h('label', { for: 'p', text: 'Password' }), pass),
    btn,
    h('a', { href: '/', class: 'hint', text: '← Back to site' }));
  app.append(h('div', { class: 'login' }, form));
  user.focus();
}

async function badge(el) {
  try {
    const s = await api.stats();
    el.textContent = s.unreadMessages || '';
    el.hidden = !s.unreadMessages;
  } catch { /* ignore */ }
}

function shell(active) {
  const unread = h('span', { class: 'badge', hidden: true });
  const side = h('nav', { class: 'sidebar', id: 'sidebar', 'aria-label': 'Admin' },
    NAV.map(([key, label]) => h('a', { href: `#/${key}`, class: key === active ? 'is-active' : '', 'aria-current': key === active ? 'page' : null },
      label, key === 'messages' ? unread : null)),
    h('div', { class: 'sidebar__foot' },
      h('a', { href: '/', target: '_blank', rel: 'noopener', text: 'View public site ↗' }),
      h('span', { text: `Signed in as ${current.username}` }),
      h('button', { class: 'btn btn--ghost btn--sm', type: 'button', text: 'Sign out', onclick: async () => {
        try { await api.logout(); } finally { current = null; location.hash = ''; route(); }
      } })));
  const menuBtn = h('button', { class: 'btn btn--ghost btn--sm', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'sidebar', text: 'Menu', onclick: (e) => {
    const open = side.classList.toggle('is-open'); e.currentTarget.setAttribute('aria-expanded', String(open));
  } });
  const main = h('main', { class: 'content', id: 'view', tabindex: '-1' });
  clear(app);
  app.append(h('div', { class: 'shell' }, h('div', { class: 'topbar' }, h('b', { text: 'Admin' }), menuBtn), side, main));
  badge(unread);
  return main;
}

async function route() {
  if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  if (!current) {
    try { current = await api.me(); } catch { return loginView(); }
  }
  const parts = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/');
  const [section, arg] = parts;
  const known = NAV.some(([k]) => k === section);
  const key = known ? section : 'dashboard';
  const main = shell(key);
  const ctx = { navigate, user: current };
  document.title = `${NAV.find(([k]) => k === key)[1]} | Admin`;

  try {
    let result;
    if (key === 'dashboard') result = await dashboard.render(main, ctx);
    else if (key === 'projects') result = arg ? await projectForm.render(main, { ...ctx, id: arg }) : await projects.render(main, ctx);
    else if (key === 'skills') result = await skills.render(main, ctx);
    else if (key === 'profile') result = await profile.render(main, ctx);
    else if (key === 'settings') result = await settings.render(main, ctx);
    else if (key === 'messages') result = await messages.render(main, ctx);
    else result = await account.render(main, ctx);
    if (typeof result === 'function') cleanup = result;
  } catch (e) {
    if (e.status === 401) { current = null; toast('Your session expired. Please sign in again.', 'err'); return loginView(); }
    clear(main);
    main.append(h('div', { class: 'form-error', role: 'alert', text: e.message }));
  }
  return undefined;
}

window.addEventListener('hashchange', route);
route();
