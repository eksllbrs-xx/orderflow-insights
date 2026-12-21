# OrderFlow Insights

A sales dashboard for shop admins, built on the reports API of [OrderFlow](https://github.com/eksllbrs-xx/orderflow-ecommerce-api). React 19 + TypeScript, served by nginx in front of the API.

> **Work in progress.** Sign-in, the date range, KPI cards, the sales chart (with table and CSV), top products, orders by status and low stock work against the real OrderFlow API. End-to-end tests come next; this README will then get the full feature list, screenshots and design notes.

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

## Docs

- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Design decisions](docs/decisions.md)

## License

[MIT](LICENSE) © 2026 Erika Llabres
