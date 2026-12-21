# OrderFlow Insights

A sales dashboard for shop admins, built on the reports API of [OrderFlow](https://github.com/eksllbrs-xx/orderflow-ecommerce-api). React 19 + TypeScript, served by nginx in front of the API.

> **Work in progress.** The dashboard is feature-complete and tested end to end against the real OrderFlow API. This README will next get the full feature list, screenshots and design notes.

## Run it

Needs Docker. Builds OrderFlow from its GitHub repository at a pinned commit.

```bash
cp .env.example .env        # then replace every change-me value
docker compose up --build
```

Open http://localhost:8081 and sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from your `.env`.

A new database is empty. To fill it with generated demo data (12 `DEMO-` products, about 1,400 orders over the last 120 days), start the stack with the `demo` profile once:

```bash
docker compose --profile demo up --build
```

The generator is OrderFlow's own tool; it only writes to this stack's MySQL and does nothing if demo data is already there.

## Develop

Needs Node 24 (see `.nvmrc`) and an OrderFlow API on http://localhost:8080 (the compose stack publishes one there; set `ORDERFLOW_API_URL` to use another).

```bash
npm install
npm run dev          # http://localhost:5173, /api is proxied to OrderFlow
npm test             # Vitest + Testing Library, API mocked with MSW
npm run lint && npm run typecheck && npm run build
```

## End-to-end tests

Playwright drives a real Chromium against the running stack (nothing mocked), and axe checks every screen
against WCAG 2.2 A/AA in light and dark mode. Start the stack with demo data first, then:

```bash
npx playwright install chromium   # once
E2E_ADMIN_EMAIL=<SEED_ADMIN_EMAIL> E2E_ADMIN_PASSWORD=<SEED_ADMIN_PASSWORD> npm run e2e
```

A run signs in about 8 times. OrderFlow allows 10 sign-ins a minute per address, and behind nginx every
browser shares one, so wait a minute between runs, or set `AUTH_RATE_LIMIT_PER_MINUTE` higher in `.env`
for a test stack (CI uses 100).

## Docs

- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Design decisions](docs/decisions.md)
- [Performance measurements](docs/performance.md)

## License

[MIT](LICENSE) © 2026 Erika Llabres
