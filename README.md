# Job Tracker

Track job applications across cities: a board, a table and a map of where each role is.

Work in progress. This repository currently holds the project setup and the design mock.

## Stack

- Angular 22, TypeScript 6, Signals
- Vitest for unit tests, ESLint and Prettier
- Node 24 (see `.nvmrc`)

Planned: Google Maps, a NestJS + MongoDB API, Playwright end-to-end tests.

## Layout

- `web/` is the Angular app.
- `design/mock/` is the static HTML mock the screens are built from.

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
