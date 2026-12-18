# Variant 7 — Movie and TV Watchlist (Assignment 2)

An Express 5 application with the MVC pattern and server-rendered EJS pages. Users can create, read, update and delete **shows** (movies and series), search, filter and sort the list, and estimate binge time with the binge-time calculator. Data is stored in `data/shows.json`; in A3 only the repository will be replaced by PostgreSQL.

Runtime dependencies: `express` and `ejs` only. `supertest` is a dev dependency used by the tests.

## Run it

```sh
npm install
npm start        # http://localhost:3000   (PORT=3001 npm start to change the port)
npm run dev      # restarts on file changes
npm test         # unit and integration tests (node:test and Supertest)
```

## Pages

| Method | Path | Purpose | Success | Errors |
|---|---|---|---|---|
| GET | `/` | Home | 200 | — |
| GET | `/shows` | List with search, filter, sort and pagination | 200 | 400 invalid query |
| GET | `/shows/new` | Empty form | 200 | — |
| POST | `/shows` | Create | 303 → `/shows/:id?msg=created` | 400 / 409 form shown again |
| GET | `/shows/:id` | Details | 200 | 404 |
| GET | `/shows/:id/edit` | Filled form | 200 | 404 |
| POST | `/shows/:id` | Update | 303 → `/shows/:id?msg=updated` | 400, 404, 409 |
| POST | `/shows/:id/delete` | Delete (browser `confirm()`) | 303 → `/shows?msg=deleted` | 404 |
| GET | `/calculator` | Binge-time calculator | 200 | 400 |
| GET | `/about` | Student and variant details | 200 | — |

## JSON endpoints

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/api/shows` | 200, array (same `q`, `status`, `sort`, `order` as the list page) | 400 |
| GET | `/api/shows/:id` | 200, object | 404 `{ "error": "NotFound", "message": "…" }` |
| GET | `/api/calculate?episodes=16&episodeLengthMin=90&hoursPerDay=3&startDate=2026-12-14` | 200, calculator result | 400 JSON |

### List query

- `q` — case-insensitive search in title, genre and notes
- `status` — `plan`, `watching`, `done` or `dropped`
- `sort` — `title`, `year`, `rating` or `createdAt`; `order` — `asc` or `desc`
- `page` and `limit` (1–50, default 6) — pagination on the HTML list; the links keep the current filters

Any other value returns 400.

## Show fields (Variant 7)

| Field | Rule |
|---|---|
| `title` | text, 2–200 characters, required |
| `type` | `movie` or `series`, required |
| `year` | whole number 1888–2100, required |
| `genres` | array, 1–5 values from: drama, comedy, thriller, sci-fi, fantasy, action, animation, documentary |
| `status` | `plan`, `watching`, `done` or `dropped`, required |
| `rating` | whole number 1–10, optional |
| `episodes`, `episodeLengthMin` | extra fields used by the calculator link: whole numbers 1–10000 and 1–600, required |
| `notes` | extra field, text up to 1000 characters, optional |
| `id`, `createdAt`, `updatedAt` | set by the repository |

The schema lives in `models/show.schema.js`. The same schema is used by create, update and the form (labels and HTML validation attributes).

## Business rules (`services/shows.service.js`)

1. **Unique title and year**: a second show with the same title (case-insensitive) and year returns **409 Conflict**.
2. **State rule**: a show with status `done` cannot go back to `plan` → **409 Conflict**.
3. **Related fields**: a `movie` must have exactly 1 episode, and a show with status `plan` cannot have a rating → **400**.

On the form, the message is shown at the top and next to the field.

## Structure

```
app.js, server.js
routes/        pages.routes.js, shows.routes.js, api.routes.js, calculator.routes.js
controllers/   shows.controller.js, calculator.controller.js, pages.controller.js
services/      shows.service.js        business rules, no req/res
models/        shows.repository.js     reads and writes data/shows.json
               show.schema.js          fields, enums and query rules
middlewares/   logger.js, validate.js, load-item.js, form-view.js, not-found.js, error-handler.js
views/         partials/header, partials/footer, home, about, error, calculator, shows/list|show|form
lib/           calculator.js, validate.js (calculator input), validation.js, http-error.js, request.js, query-string.js
data/          shows.json (11 seed records)
public/        style.css, js/app.js
tests/         calculator.test.js, validate.test.js, validation.test.js, shows.test.js
```

Middleware order in `app.js`: parsers and static → logger → routes → not found → error handler. The error handler has four parameters and is last, so it receives every error from the middleware and routes before it.

## Security

User data is printed only with `<%= %>` (escaped). `<%- %>` is used only to include partials. The test `user input is escaped in HTML (XSS)` creates a show titled `<script>alert(1)</script>` and checks that it is shown as text.

## Screenshots for LMS

Add a `screenshots/` folder with: the list with filters, the form with errors, the details page, the 404 page, and the `<script>` test (the show title displayed as text, no alert).

## Git submission

Work on branch `a2`, make at least 8 meaningful commits, open a pull request into `main`, merge it and create tag `a2-final`. Do not commit `node_modules/`.
