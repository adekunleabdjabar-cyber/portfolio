# Developer Portfolio (Full-Stack Web Developer)

A portfolio website with a private admin dashboard. Projects, skills, profile, education, site settings and contact messages are all stored in MongoDB and managed from `/admin`, so adding a project never requires editing code.

**Stack:** Node.js, Express, MongoDB (Mongoose), vanilla JavaScript (ES modules), custom CSS.

## Features

- Public site: hero, about, skills, projects (search, category and technology filters, featured section, detail modal with shareable `/projects/<slug>` links), education, contact form.
- Admin (`/admin`): sign in, dashboard stats, project create/edit/delete, image uploads, reorder, publish/unpublish, feature, archive, preview before publishing, skills, profile and education, website and SEO settings, contact inbox, change password.
- Security: bcrypt password hashing, server-side sessions (httpOnly cookie), account lockout, rate limiting, Helmet and a strict Content Security Policy, CSRF header check, input validation and HTML stripping, NoSQL-injection sanitising, upload type checks by file signature, size limits.
- SEO: server-rendered title, description, Open Graph and Twitter tags, canonical URL, JSON-LD, `sitemap.xml`, `robots.txt`.

## Project structure

```
backend/   Express API (config, models, controllers, routes, middleware, services, tests)
frontend/  Public site (index.html, css, js/components, js/services) and admin (frontend/admin)
```

## Run locally

Requirements: Node 18+, a MongoDB database (local or free MongoDB Atlas).

```bash
npm install
cp .env.example .env        # then edit .env (see below)
npm run seed:admin          # creates your admin account from the ADMIN_* variables
npm run dev                 # http://localhost:5000  (admin: http://localhost:5000/admin)
```

Generate a session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

After seeding, remove `ADMIN_PASSWORD` from your `.env`. The seed script never overwrites an existing admin.

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string (Atlas or local) |
| `SESSION_SECRET` | yes | Long random string used to sign session cookies |
| `SITE_URL` | production | Public URL, no trailing slash. Used for canonical URLs, sitemap, Open Graph |
| `NODE_ENV` | production | Set to `production` (enables secure cookies) |
| `PORT` | no | Defaults to 5000 (hosts usually set this for you) |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | seeding | First admin account (password: 10+ characters) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | production | Persistent image storage. Without them, images go to local disk and are lost on most hosts |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `NOTIFY_EMAIL_TO` | optional | Email notification for new contact messages. Messages are always saved and visible in the admin inbox |
| `CORS_ORIGINS`, `COOKIE_SAMESITE` | split hosting only | See "Hosting the frontend separately" |

Never commit `.env`. It is already in `.gitignore`.

## Deploy (recommended: one service)

The Express server serves both the API and the frontend, which keeps cookies, CORS and SEO tags simple.

### 1. Database: MongoDB Atlas
1. Create a free cluster, then a database user (Database Access).
2. Network Access: allow your host's IPs (for Render use `0.0.0.0/0` on the free tier).
3. Copy the connection string, replace the password, and add a database name:
   `mongodb+srv://USER:PASSWORD@cluster.mongodb.net/portfolio?retryWrites=true&w=majority`

### 2. Images: Cloudinary
Create a free account and copy the cloud name, API key and API secret from the dashboard.

### 3. App: Render (or any Node host)
1. Push this repository to GitHub (check that `.env` is not included).
2. In Render, create a **Web Service** from the repo (or use the included `render.yaml`).
   - Build command: `npm install`
   - Start command: `npm start`
3. Add the environment variables from the table above (`NODE_ENV=production`, `SITE_URL=https://your-app.onrender.com`, and so on).
4. After the first deploy, create your admin account. In Render's **Shell** tab run:
   `ADMIN_USERNAME=you ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-long-unique-password' npm run seed:admin`
   (On a plan without Shell access, run `npm run seed:admin` locally with `MONGODB_URI` pointed at the Atlas database.)
5. Open `https://your-app.onrender.com/admin`, sign in, and add your content.

Render's free tier sleeps after inactivity, so the first visit can be slow. Use a paid instance or a keep-alive monitor for a professional first impression.

### Hosting the frontend separately (optional)
Not recommended, because you lose the server-rendered SEO tags and `/projects/<slug>` deep links unless you add rewrites. If you still want Vercel or Netlify for the frontend:
1. Deploy the `frontend/` folder as a static site; add a rewrite sending `/projects/*` to `/index.html`.
2. Set `API_BASE` in `frontend/js/config.js` to your API origin.
3. On the API set `CORS_ORIGINS=https://your-frontend.vercel.app` and `COOKIE_SAMESITE=none`.

## Managing content

- **Projects:** Admin, then Projects, then New project. Nothing is public until **Published** is ticked. Mark a project **Featured** to show it first. Planned and Archived projects stay hidden unless enabled in Website settings.
- **Skills, profile, education, SEO:** each has its own admin page. The title defaults to "Full-Stack Web Developer".
- **Degree and certifications** are blank until you fill them in. Nothing is invented.

## Tests

```bash
npm test
```

Runs an API test suite against an in-memory MongoDB (it downloads a MongoDB binary the first time, so it needs normal internet access). It covers authentication, access control, validation, uploads, project publishing rules and the contact form.

## Extending

Models, controllers and routes are separate, so a feature like a blog is a new model, controller and route file registered in `backend/app.js`, plus a new component in `frontend/js/components`.
