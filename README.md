# BAUST CSE CQI Surveys

Five survey forms (course evaluation, PO attainment, employer, alumni, faculty) built with React and Vite. A small Express server checks each response and saves it to PostgreSQL, because a browser cannot connect to the database directly.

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

## Data

Each survey has its own table with one column per question. Ratings are stored as 1 to 4. "Not applicable" and "Cannot judge" are stored as NULL, so `AVG()` leaves them out.

`npm run db:setup` does not alter tables that already exist. If you add or rename a question after setup, change the table by hand as well.
