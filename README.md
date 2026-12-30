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

## Where things are

- `shared/surveys.ts`: every question, option and scale. The forms, checks and tables all come from this file.
- `shared/courses.ts`: courses by level-term, with their mapped POs.
- `shared/validate.ts`: the checks, used by both the browser and the server.
- `server/`: the API, database connection and table setup.
- `src/`: the website.

Change `COURSE_EVALUATION_SEMESTER` in `shared/surveys.ts` at the start of each course evaluation round.

## Admin view

`/super-admin` lists every response and downloads them as CSV. Nothing on the site links to it. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then restart the server. Sign-ins last 8 hours, and restarting the server ends them. Behind a hosting proxy, also set `TRUST_PROXY` (see `.env.example`) so the right IP address is saved. Use https when hosted.

## Data

Each survey has its own table with one column per question. Ratings are stored as 1 to 4. "Not applicable" is stored as NULL, so `AVG()` leaves them out.

Every response also saves `submitted_at`, `ip_address` and `device_id`. The device ID is a random ID kept in the browser, because browsers do not reveal a hardware ID. Clearing browser data or using another browser gives a new one, and everyone on a shared lab computer's browser has the same one.

Apart from adding those columns, `npm run db:setup` does not alter tables that already exist. If you add or rename a question after setup, change the table by hand as well.
