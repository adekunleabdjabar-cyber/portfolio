const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const session = require('express-session');
const mongoSanitize = require('express-mongo-sanitize');
const { env } = require('./config/env');
const { requireCsrfHeader } = require('./middleware/auth');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { UPLOAD_DIR } = require('./services/storage');
const Settings = require('./models/Settings');
const Profile = require('./models/Profile');
const Project = require('./models/Project');

const FRONTEND = path.join(__dirname, '..', 'frontend');
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function createApp({ sessionStore } = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com'],
          'img-src': ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
          'connect-src': ["'self'", ...env.corsOrigins],
          'frame-ancestors': ["'none'"],
          'object-src': ["'none'"],
          'upgrade-insecure-requests': env.isProd ? [] : null,
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(compression());
  app.use(express.json({ limit: '200kb' }));
  app.use(mongoSanitize());

  if (env.corsOrigins.length) {
    app.use('/api', cors({ origin: env.corsOrigins, credentials: true, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'X-Requested-With'] }));
  }

  app.use(
    session({
      name: 'portfolio.sid',
      secret: env.sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: sessionStore,
      cookie: {
        httpOnly: true,
        secure: env.isProd,
        sameSite: env.cookieSameSite,
        maxAge: 1000 * 60 * 60 * 8,
      },
    })
  );

  // ---- API ----
  app.use('/api', apiLimiter, requireCsrfHeader);
  app.get('/api/health', (req, res) => res.json({ success: true, data: { status: 'ok' } }));
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/projects', require('./routes/projects'));
  app.use('/api/profile', require('./routes/profile'));
  app.use('/api/skills', require('./routes/skills'));
  app.use('/api/settings', require('./routes/settings'));
  app.use('/api/contact', require('./routes/contact'));
  app.use('/api/messages', require('./routes/contact').inbox);
  app.use('/api/uploads', require('./routes/uploads'));
  app.get('/api/stats', require('./middleware/auth').requireAdmin, require('./controllers/profileController').stats);
  app.use('/api', notFound);

  // ---- Static ----
  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', immutable: true, index: false, dotfiles: 'deny', setHeaders: (r) => r.setHeader('X-Content-Type-Options', 'nosniff') }));

  // robots + sitemap
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${env.siteUrl}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', async (req, res, next) => {
    try {
      const s = await Settings.findOne({ key: 'main' });
      const statuses = ['Completed', 'In Progress', ...(s?.showPlannedProjects ? ['Planned'] : []), ...(s?.showArchivedProjects ? ['Archived'] : [])];
      const projects = await Project.find({ published: true, status: { $in: statuses } }).select('slug updatedAt');
      const urls = [`<url><loc>${env.siteUrl}/</loc></url>`, ...projects.map((p) => `<url><loc>${env.siteUrl}/projects/${esc(p.slug)}</loc><lastmod>${p.updatedAt.toISOString()}</lastmod></url>`)];
      res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`);
    } catch (e) { next(e); }
  });

  // Server-rendered meta tags so crawlers and social previews see real content.
  const template = () => fs.readFileSync(path.join(FRONTEND, 'index.html'), 'utf8');
  async function renderIndex(req, res, next) {
    try {
      const [s, p] = await Promise.all([Settings.findOne({ key: 'main' }), Profile.findOne({ key: 'main' })]);
      let title = s?.seo?.title || 'Portfolio';
      let description = s?.seo?.description || '';
      let image = s?.seo?.ogImage || p?.profileImage?.url || '';
      let canonical = `${env.siteUrl}/`;
      if (req.params.slug) {
        const proj = await Project.findOne({ slug: String(req.params.slug).toLowerCase(), published: true });
        if (proj) {
          title = `${proj.title} | ${s?.siteName || ''}`.replace(/ \| $/, '');
          description = proj.shortDescription;
          image = proj.thumbnail?.url || image;
          canonical = `${env.siteUrl}/projects/${proj.slug}`;
        }
      }
      if (image && image.startsWith('/')) image = env.siteUrl + image;
      const sameAs = Object.values(p?.socialLinks?.toObject?.() || {}).filter(Boolean);
      const ld = { '@context': 'https://schema.org', '@type': 'Person', name: p?.name, jobTitle: p?.title, url: env.siteUrl, ...(image ? { image } : {}), ...(sameAs.length ? { sameAs } : {}) };
      const html = template()
        .replace(/{{TITLE}}/g, esc(title))
        .replace(/{{DESCRIPTION}}/g, esc(description))
        .replace(/{{KEYWORDS}}/g, esc((s?.seo?.keywords || []).join(', ')))
        .replace(/{{CANONICAL}}/g, esc(canonical))
        .replace(/{{OG_IMAGE}}/g, esc(image))
        .replace(/{{SITE_NAME}}/g, esc(s?.siteName || ''))
        .replace(/{{JSON_LD}}/g, JSON.stringify(ld).replace(/</g, '\\u003c'));
      res.type('html').send(html);
    } catch (e) { next(e); }
  }
  app.get('/', renderIndex);
  app.get('/index.html', renderIndex);
  app.get('/projects/:slug', renderIndex);

  app.use(express.static(FRONTEND, { maxAge: env.isProd ? '1h' : 0, index: false, dotfiles: 'deny' }));
  app.use('/admin', (req, res, next) => (req.path === '/' ? res.sendFile(path.join(FRONTEND, 'admin', 'index.html')) : next()));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
