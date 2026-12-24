# Architecture and Implementation Plan

## Decisions
- **Single deployable**: Express serves the API (`/api/*`) and the static frontend. This avoids CORS and cross-site cookie problems. CORS is still configurable if the frontend is hosted separately.
- **Styling**: one approach only, organised custom CSS with design tokens (CSS variables).
- **Frontend**: vanilla JS ES modules. Public site is a single page with a project detail modal; admin is a separate page (`/admin/`).
- **Auth**: `express-session` + `connect-mongo` store, httpOnly cookie, bcrypt password hashes, CSRF defence via SameSite cookie plus a custom header check on state-changing requests.
- **Uploads**: multer (memory) -> validated (type, size, magic bytes) -> Cloudinary when configured, local disk fallback for development only.
- **No seeded projects**: the site launches with an empty state; content is added from the admin.
- **Title**: "Full-Stack Web Developer".

## Folder layout
```
portfolio/
├── frontend/
│   ├── index.html
│   ├── admin/            (admin SPA: index.html, admin.js, admin.css)
│   ├── css/
│   ├── js/
│   │   ├── components/   (nav, hero, about, skills, projects, education, contact, modal)
│   │   ├── services/     (api.js)
│   │   └── main.js
│   └── assets/
├── backend/
│   ├── config/           (env, db, upload/storage)
│   ├── controllers/
│   ├── middleware/       (auth, validate, errors, rateLimit, upload)
│   ├── models/           (Admin, Profile, Project, Skill, Message, Settings)
│   ├── routes/
│   ├── services/         (storage, mailer)
│   ├── scripts/          (seedAdmin.js)
│   ├── utils/
│   └── server.js
├── .env.example  .gitignore  README.md  package.json
```

## API (all responses: `{ success, data?, message?, errors? }`)
| Area | Endpoints | Access |
|---|---|---|
| Auth | POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me | public / session |
| Projects | GET /api/projects, GET /api/projects/:slug | public (published + visible only) |
| Projects (admin) | GET /api/projects/admin/all, POST, PUT /:id, DELETE /:id, PATCH /reorder | admin |
| Profile | GET /api/profile, PUT /api/profile | public / admin |
| Skills | GET /api/skills, POST, PUT /:id, DELETE /:id, PATCH /reorder | public / admin |
| Settings | GET /api/settings, PUT /api/settings | public (safe fields) / admin |
| Contact | POST /api/contact | public, rate limited + honeypot |
| Messages | GET/PATCH/DELETE /api/messages | admin |
| Uploads | POST /api/uploads | admin |
| Stats | GET /api/stats | admin |

## Stages
1. Scaffold (this stage)
2. Public frontend
3. Backend + models + API
4. Auth + admin shell
5. Project management (CRUD, uploads, reorder, preview)
6. Profile, skills, settings management
7. Contact system + inbox
8. Test with in-memory MongoDB
9. Performance and security pass
10. Deployment docs and README
