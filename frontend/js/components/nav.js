export function initNav(settings) {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');
  document.getElementById('nav-initials').textContent = settings.initials || '··';
  document.getElementById('nav-logo').setAttribute('aria-label', `${settings.siteName || 'Home'} – home`);

  const close = () => { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Active section indicator
  const links = [...menu.querySelectorAll('a[data-section]')];
  const byId = new Map(links.map((a) => [a.dataset.section, a]));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
        const a = byId.get(en.target.id);
        if (a) { a.classList.add('is-active'); a.setAttribute('aria-current', 'true'); }
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  byId.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}
