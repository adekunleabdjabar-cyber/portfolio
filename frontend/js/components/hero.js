import { h, icon, clear, safeUrl, imgUrl } from '../utils.js';

const span = (cls, text) => h('span', { class: cls, text });

function terminal(profile, skills) {
  const stack = skills.slice(0, 4).map((s) => s.name);
  const line = (...parts) => [...parts, '\n'];
  const code = h('code', {},
    line(span('tk-kw', 'const '), 'developer = {'),
    line('  ', span('tk-key', 'name'), ': ', span('tk-str', `"${profile.name}"`), ','),
    line('  ', span('tk-key', 'role'), ': ', span('tk-str', `"${profile.title}"`), ','),
    profile.location ? line('  ', span('tk-key', 'location'), ': ', span('tk-str', `"${profile.location}"`), ',') : null,
    stack.length ? line('  ', span('tk-key', 'stack'), ': [', stack.map((s, i) => [span('tk-str', `"${s}"`), i < stack.length - 1 ? ', ' : '']), '],') : null,
    line('  ', span('tk-key', 'openToWork'), ': ', span('tk-kw', String(Boolean(profile.availability?.enabled))), ','),
    line('};'),
    line(span('tk-com', '// always learning, always building'))
  );
  return h('div', { class: 'terminal', 'aria-hidden': 'true' },
    h('div', { class: 'terminal__bar' }, h('i'), h('i'), h('i'), h('span', { text: 'developer.js' })),
    h('pre', { class: 'terminal__body' }, code));
}

export function renderHero(root, profile, skills) {
  clear(root);
  const gh = safeUrl(profile.socialLinks?.github);
  const li = safeUrl(profile.socialLinks?.linkedin);
  const resume = safeUrl(profile.resumeUrl);
  const avatar = imgUrl(profile.profileImage?.url);

  root.append(
    h('div', { class: 'container hero__grid' },
      h('div', { class: 'reveal' },
        profile.availability?.enabled ? h('div', { class: 'availability', text: profile.availability.text || 'Available for opportunities' }) : null,
        avatar ? h('img', { class: 'avatar', src: avatar, alt: `Portrait of ${profile.name}`, width: 120, height: 120, decoding: 'async' }) : null,
        h('p', { class: 'hero__hello' }, "Hello, I'm ", h('span', { class: 'hero__name', text: profile.name })),
        h('p', { class: 'hero__role', text: profile.title }),
        h('h1', { class: 'hero__title', id: 'hero-title', text: profile.headline }),
        h('p', { class: 'hero__intro', text: profile.intro }),
        h('div', { class: 'hero__cta' },
          h('a', { class: 'btn btn--primary', href: '#projects', text: 'View My Projects' }),
          h('a', { class: 'btn btn--ghost', href: '#contact', text: 'Contact Me' }),
          resume ? h('a', { class: 'btn btn--ghost', href: resume, target: '_blank', rel: 'noopener noreferrer' }, icon('download'), 'Resume') : null
        ),
        h('div', { class: 'hero__social' },
          gh ? h('a', { class: 'icon-link', href: gh, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'GitHub profile' }, icon('github')) : null,
          li ? h('a', { class: 'icon-link', href: li, target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'LinkedIn profile' }, icon('linkedin')) : null
        )
      ),
      h('div', { class: 'reveal' }, terminal(profile, skills))
    )
  );
}
