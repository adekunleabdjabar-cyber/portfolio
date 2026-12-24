import { api } from './services/api.js';
import { h, clear } from './utils.js';
import { initNav } from './components/nav.js';
import { renderHero } from './components/hero.js';
import { renderAbout } from './components/about.js';
import { renderSkills } from './components/skills.js';
import { renderProjects } from './components/projects.js';
import { renderEducation } from './components/education.js';
import { renderContact } from './components/contact.js';
import { openProjectModal, closeProjectModal } from './components/modal.js';

const $ = (id) => document.getElementById(id);

function observeReveals() {
  const items = document.querySelectorAll('.reveal:not(.is-visible)');
  if (!('IntersectionObserver' in window)) { items.forEach((i) => i.classList.add('is-visible')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.08 });
  items.forEach((i) => io.observe(i));
}

function renderFooter(profile, settings) {
  const f = $('footer');
  clear(f);
  f.append(
    h('span', { text: `© ${new Date().getFullYear()} ${profile.name}` }),
    h('span', { text: profile.title })
  );
}

function showError(message) {
  $('main').prepend(h('div', { class: 'container error-wrap' }, h('div', { class: 'empty', role: 'alert', text: message })));
}

function handleRoute() {
  const m = location.pathname.match(/^\/projects\/([^/]+)\/?$/);
  if (m) openProjectModal(decodeURIComponent(m[1]));
  else closeProjectModal({ pushHistory: false });
}

async function init() {
  try {
    const [profile, settings, skills, projects] = await Promise.all([api.profile(), api.settings(), api.skills(), api.projects()]);
    initNav(settings);
    renderHero($('home'), profile, skills);
    renderAbout($('about'), profile);
    renderSkills($('skills'), skills);
    renderProjects($('projects'), projects);
    renderEducation($('education'), profile);
    renderContact($('contact'), profile);
    renderFooter(profile, settings);
    observeReveals();
    window.addEventListener('popstate', handleRoute);
    if (location.pathname.startsWith('/projects/')) handleRoute();
  } catch (err) {
    showError(`The portfolio could not be loaded. ${err.message}`);
  }
}

init();
