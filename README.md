# Variant 7 — Movie and TV Watchlist

A plain Node.js HTTP server (no Express and no runtime dependencies). The calculator estimates binge time from episode count, episode length, hours available each day, and a start date.

## Run it

```sh
npm install
npm test
npm start
```

Open <http://localhost:3000>. On macOS/Linux, use `PORT=3001 npm start` if port 3000 is already in use.

## Calculator rules

- Episodes: whole number from 1 to 10,000.
- Episode length: whole number from 1 to 600 minutes.
- Viewing time: 0.5 to 24 hours per day.
- Start date: a real calendar date.
- Total time is episodes × episode length. Days needed are rounded up. The start date counts as day one.
- Categories: weekend (up to 2 days), week (3–7 days), long run (more than 7 days).

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Calculator form |
| GET | `/style.css` | Page styling |
| POST | `/calculate` | Validate form, calculate, save, and show HTML result |
| GET | `/api/calculate?episodes=16&episodeLengthMin=90&hoursPerDay=3&startDate=2026-12-14` | Calculate and return JSON |
| GET | `/api/history?limit=20` | Newest-first history, limit 1–100 |
| DELETE | `/api/history` | Clear history, returns 204 |
| GET | `/api/history.csv` | Download history as CSV |
| GET | `/history` | Show the latest 10 calculations in HTML |
| GET | `/about` | Show student and variant details |

Unknown paths return 404. Unsupported methods on known paths return 405 with an `Allow` header. Form requests larger than 10 KB return 413. Validation errors return 400. Corrupt history JSON is logged on the server and returns a generic 500 response.

## Project files

- `server.js` — HTTP server, routes, and request logging
- `lib/calculator.js` — pure calculation function
- `lib/validate.js` — server-side input validation
- `lib/storage.js` — asynchronous JSON history with queued writes
- `lib/http-utils.js` — HTML/JSON responses and streamed form-body reader
- `public/` — form and responsive styles
- `tests/` — calculator and validation tests
- `data/history.json` — saved calculations

## Screenshots for LMS

Before submitting, add screenshots in a `screenshots/` folder: the form, a successful result, a 400 validation page, and the `/api/calculate` JSON response in Postman or a browser. Use invalid data with curl for the 400 example if the browser's built-in form checks block submission.

## Personal details and Git submission

The project currently displays Salamat Toremuratov and student ID 253540. Confirm both are correct before submission. Submit the `a1` branch through a pull request into `main`, merge it, and create tag `a1-final`. Do not commit `node_modules/`.
