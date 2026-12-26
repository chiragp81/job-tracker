# Job Tracker

Track job applications across cities: a board, a table and a map of where each role is.

Work in progress. The structure, data layer and demo data are in place; the screens are still basic.

## Stack

- Angular 22, TypeScript 6, Signals, Angular Material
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
