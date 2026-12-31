# BAUST CSE CQI Surveys

Four survey forms (course evaluation, PO attainment, employer, alumni) built with React and Vite. A small Express server checks each response and saves it to PostgreSQL, because a browser cannot connect to the database directly.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
cp .env.example .env   # then fill in the database details
npm run db:setup       # creates any missing tables, leaves existing ones alone
npm run dev            # http://localhost:5173
```

For production, run `npm run build`, then `npm start`. The server delivers the site and the API together on port 8787 (`PORT` and `HOST` can change this).

## Vercel

`vercel.json` makes every page address open directly and sends `/api` to the server code through `api/index.ts`. Vercel cannot reach a database on your own computer, so it needs a PostgreSQL database that is reachable from the internet:

1. The server creates any missing tables on the first request each instance answers, so Vercel needs no setup step. To make the tables before the first visitor instead, put the hosted database's details in `.env` and run `npm run db:setup`.
2. In the Vercel project, under Settings, Environment Variables, add `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
3. Redeploy, then open `/api/health`. It shows `{"ok":true}` when the database is connected.

## Where things are

- `shared/surveys.ts`: every question, option and scale. The forms, checks and tables all come from this file.
- `shared/courses.ts`: courses by level-term, with their mapped POs.
- `shared/validate.ts`: the checks, used by both the browser and the server.
- `server/`: the API, database connection and table setup.
- `src/`: the website.

Change `COURSE_EVALUATION_SEMESTER` in `shared/surveys.ts` at the start of each course evaluation round.

## Admin view

`/super-admin` lists every response and downloads them as CSV. Nothing on the site links to it. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then restart the server. Sign-ins last 8 hours, and changing the password ends them. Behind a hosting proxy other than Vercel, also set `TRUST_PROXY` (see `.env.example`) so the right IP address is saved. Use https when hosted.

## Data

Each survey has its own table with one column per question. Ratings are stored as 1 to 4. "Not applicable" is stored as NULL, so `AVG()` leaves them out.

Every response also saves `submitted_at`, `ip_address` and `device_id`. The device ID is a random ID kept in the browser, because browsers do not reveal a hardware ID. Clearing browser data or using another browser gives a new one, and everyone on a shared lab computer's browser has the same one.

Apart from adding those columns, `npm run db:setup` does not alter tables that already exist. If you add or rename a question after setup, change the table by hand as well.
