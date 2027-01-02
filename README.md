# Job Tracker

Track job applications across cities: a board, a table and a map of where each role is.

Work in progress. The web app runs in the browser today. The API with accounts is built and tested; connecting the two, and automatic updates from email, come next.

## Features

- Board with drag and drop between stages, and a table of the same jobs.
- Quick add: only company and role are required. Applied jobs get a follow-up planned a week later.
- Where you applied (Naukri, LinkedIn, referral and so on), salary in LPA, work mode and notes.
- Next step with a due date, highlighted when it is due today or overdue.
- Follow-up counter with a rule from real use: after two follow-ups without a reply, close the job.
- A reason when a job closes, and a history of every status change.
- Search by company or role, and filter by channel.

## Stack

- Angular 22, TypeScript 6, Signals, Angular Material and CDK drag and drop
- Vitest for unit tests, ESLint and Prettier
- NestJS 12 API with MongoDB (Mongoose), JWT login and Zod validation
- Node 24 (see `.nvmrc`)

Planned: Google Maps, updates from forwarded emails, Playwright end-to-end tests.

## Layout

- `web/` is the Angular app.
  - `src/app/core/jobs/` holds the job model, storage and shared state.
  - `src/app/features/` has one folder per page, each loaded on demand.
  - `src/app/layout/` is the frame around the pages.
- `api/` is the NestJS API.
  - `src/auth/` registers users, logs them in and guards every other route.
  - `src/jobs/` stores jobs; each user can reach only their own.
- `design/mock/` is the static HTML mock the screens are built from.

## Data

Pages read from `JobsStore`, which saves through `JobsRepository`. The current implementation keeps jobs in the browser and starts with demo jobs from invented companies. Anything that adds jobs supplies a `JobDraft`, so a form, an import or an API can be added without changing the pages.

## API

| Route | What it does |
| --- | --- |
| `POST /auth/register`, `POST /auth/login` | Return an access token and the user |
| `GET /auth/me` | The signed-in user |
| `GET /jobs` | The user's jobs, oldest first |
| `POST /jobs`, `POST /jobs/batch` | Add one job, or up to 500 at once |
| `PATCH /jobs/:id`, `DELETE /jobs/:id` | Change or remove a job |
| `GET /health` | Uptime check |

Choices worth knowing:

- Passwords are hashed with scrypt from Node's own crypto module, so there is no native add-on to build.
- Login does the same work for an unknown email as for a wrong password, and sign-in attempts are rate limited.
- Every request body is checked against a Zod schema; unknown fields are rejected.
- Another user's job is reported as "not found", the same as one that does not exist.
- The app refuses to start if a setting is missing or the token secret is too short.

To run it you need MongoDB on your machine:

```bash
cd api
cp .env.example .env   # then set JWT_SECRET
npm install
npm run start:dev
```

Tests: `npm test` for unit tests, `npm run test:e2e` for end-to-end tests against a separate test database.

## Run the web app locally

```bash
cd web
npm install
npm start
```

Then open http://localhost:4200.

## Checks

```bash
npm run format:check
npm run lint
npm test
npm run build
```

The same four checks run on every push through GitHub Actions.
