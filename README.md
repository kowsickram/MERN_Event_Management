# Eventrello

A college event portal. Students browse events, enrol and get a pass with an entry code. Organisers add events, manage enrolments and download attendance lists as PDF.

**Stack:** React 19, Vite, Tailwind CSS 4, Node.js, Express 5, MongoDB with Mongoose

## Run it

Needs Node 22.12 or newer. No database setup: without a `MONGO_URL`, the server starts a temporary in-memory MongoDB filled with sample events.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The sample organiser account is in `server/src/seed.js`; it exists only in the temporary database. The first start downloads a MongoDB program, so it takes longer.

## Test

```bash
npm test
```

Runs the API against a real temporary MongoDB, including students racing for the last place.

## How it works

- **Places can't be oversold.** Enrolling claims a place with one conditional database update, so two students can never take the last one. A unique index stops duplicate passes.
- **Sessions** are signed tokens in an HTTP-only cookie. The server checks the role on every organiser route.
- **Passwords** are hashed with bcrypt. Repeated failed sign-ins are blocked for 15 minutes.
- **Input** is checked on the server with Zod, and messages appear next to the right field.

## Deploy

One server hosts both the site and the API.

1. Set `NODE_ENV=production`, `MONGO_URL` and `JWT_SECRET` (see `server/.env.example`).
2. Build with `npm install --include=dev && npm run build`, start with `npm start`.
3. Set `ADMIN_USERNAME` and `ADMIN_PASSWORD`, then run `npm run seed` once to create the organiser account and sample events.
