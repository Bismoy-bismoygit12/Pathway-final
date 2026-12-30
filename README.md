# Pathway

Pathway is a mental health care web app. Patients can find a psychiatrist, book and join video visits, track daily goals and progress, keep medical reports, and get crisis help fast. Doctors get their own portal, and admins manage users, doctors, content (CMS), media and settings.

- **Frontend:** Next.js 16 (App Router) + React 19 + Tailwind CSS, deployed on **Vercel**
- **Backend:** Node.js + Express 5 REST API with MySQL, deployed on **Railway**
- Both deploy automatically on every push to `main`.

## Project structure

```
.
├── backend/              Express API
│   ├── schema.sql        Full database schema
│   ├── src/
│   │   ├── server.js     App entry point (routes, CORS, health checks)
│   │   ├── config/       DB pool, migrations, seed data, allowed origins
│   │   ├── controllers/  Request handlers (auth, doctors, appointments, admin, ...)
│   │   ├── routes/       Route definitions, mounted under /api/*
│   │   ├── middleware/   Auth (JWT, roles) and file uploads
│   │   ├── services/     Email, AI chat (Gemini/OpenAI), storage, admin logs
│   │   └── scripts/      One-off scripts (e.g. set Super Admin password)
│   └── tests/            API tests (node:test)
└── frontend/             Next.js app
    └── src/
        ├── app/          Routes: one folder per URL, plus the root layout and global styles
        ├── views/        One file per screen (admin screens in views/admin/)
        ├── lib/          Navigation layer, icon set, validation
        ├── components/   Layout, chat widget, relaxation tools, common UI
        ├── context/      Auth, theme, language, notifications, CMS
        ├── services/     Typed API client per feature
        ├── i18n/         English and Bangla translations
        └── data/         Static JSON content
```

## Requirements

- Node.js 22 or newer
- MySQL 8 (local, or a Railway MySQL database)

## Run it locally

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env   # then fill in your values, see below
npm run dev            # starts on http://localhost:5000
```

The database tables are created automatically on the first API request (migrations run on startup). You can also run them by hand with `npm run migrate`.

Minimum `backend/.env` for local development:

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=change-me-to-a-long-random-string

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=pathway_healthcare

FRONTEND_URL=http://localhost:3000
SKIP_EMAIL_VERIFICATION=true
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev            # starts on http://localhost:3000
```

When the app runs on `localhost`, it talks to `http://localhost:5000/api` by default, so no frontend `.env` is needed locally.

## Environment variables

### Backend (Railway)

| Variable | Needed | What it does |
| --- | --- | --- |
| `JWT_SECRET` | Yes | Secret used to sign login tokens |
| `JWT_EXPIRES_IN` | No | Token lifetime (e.g. `7d`) |
| `MYSQL_URL` or `DATABASE_URL` | Yes* | Full MySQL connection URL (Railway sets `MYSQL_URL`) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Yes* | Use these instead of a URL. Railway's `MYSQLHOST`, `MYSQLPORT`, etc. also work |
| `DB_SSL`, `DB_SSL_REJECT_UNAUTHORIZED`, `DB_POOL_LIMIT` | No | Database SSL and pool size |
| `FRONTEND_URL` / `CLIENT_URL` | Yes | The Vercel frontend URL, used for CORS and email links |
| `CORS_ORIGIN` / `ALLOWED_ORIGINS` | No | Extra allowed origins, comma separated |
| `PUBLIC_API_URL` / `BACKEND_URL` | No | Public URL of this API |
| `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD_HASH` | No | Creates the Super Admin on first start (hash must be bcrypt) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME` | No | SMTP email sending |
| `EMAIL_API_KEY` / `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_WEBHOOK_URL`, `EMAIL_WEBHOOK_SECRET` | No | Email by API or webhook instead of SMTP |
| `CONTACT_NOTIFY_EMAIL` | No | Where contact form messages are sent |
| `SKIP_EMAIL_VERIFICATION` | No | `true` lets users in without verifying email (dev only) |
| `AI_PROVIDER`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`, `OPENAI_API_KEY`, `OPENAI_MODEL` | No | AI chat. Keys can also be set from the admin panel |
| `TRAINING_UNLOCK`, `TRAINING_AI_DAILY_LIMIT` | No | Pathway training. `TRAINING_UNLOCK=immediate` opens the next lesson as soon as one is finished (default: the next calendar day). The limit is AI trainer calls per user per day (default 40) |
| `PREVIEW_DEMO_ACCOUNTS`, `PREVIEW_DEMO_PASSWORD` | No | Test backends only, never on the live one. `true` plus a password of 12+ characters creates three sample accounts (`demo.patient`, `demo.doctor`, `demo.admin` `@pathway.test`) in an empty database |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | No | Video calls |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | No | Media uploads storage |

\* Give either a connection URL or the separate `DB_*` values.

### Frontend (Vercel)

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Backend API URL including `/api`, e.g. `https://your-backend.up.railway.app/api`. The older `VITE_API_BASE_URL` name is still read. |

## Useful scripts

**Backend** (`cd backend`)

| Command | What it does |
| --- | --- |
| `npm run dev` | Start with auto reload (nodemon) |
| `npm start` | Start for production |
| `npm run migrate` | Run database migrations |
| `npm run admin:set-password -- "<new_password>"` | Set the Super Admin password (or pass `"<email>" "<password>"`) |
| `npm test` | Run the API tests (needs a test MySQL database) |

**Frontend** (`cd frontend`)

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Build for production into `.next/` |
| `npm run start` | Serve the production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Type check with TypeScript |

## API overview

All routes are under `/api`:

`auth`, `users`, `doctors`, `doctor` (doctor portal), `appointments`, `goals`, `progress`, `reports`, `notifications`, `payments`, `chat`, `cms`, `video`, `contact`, `admin`.

Health checks: `GET /api/health` (API) and `GET /api/db-health` (database).

## Deployment

- **Backend → Railway:** set the root directory to `backend`, start command `npm start`, and add the backend variables above. Attach a Railway MySQL database so `MYSQL_URL` is set.
- **Frontend → Vercel:** set the root directory to `frontend` and add `NEXT_PUBLIC_API_BASE_URL`. `frontend/vercel.json` sets the framework to Next.js.
- Pushing to `main` redeploys both.

## License

MIT. See [LICENSE](LICENSE).
