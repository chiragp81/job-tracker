# Job Tracker

Track job applications across cities: a board, a table and a map of where each role is.

Work in progress. It runs in the browser today; accounts, an API and automatic updates from email are planned.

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
- Node 24 (see `.nvmrc`)

Planned: Google Maps, a NestJS + MongoDB API, Playwright end-to-end tests.

## Layout

- `web/` is the Angular app.
  - `src/app/core/jobs/` holds the job model, storage and shared state.
  - `src/app/features/` has one folder per page, each loaded on demand.
  - `src/app/layout/` is the frame around the pages.
- `design/mock/` is the static HTML mock the screens are built from.

## Data

Pages read from `JobsStore`, which saves through `JobsRepository`. The current implementation keeps jobs in the browser and starts with demo jobs from invented companies. Anything that adds jobs supplies a `JobDraft`, so a form, an import or an API can be added without changing the pages.

## Run locally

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
