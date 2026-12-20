# OrderFlow Insights

A sales dashboard for shop admins, built on the reports API of [OrderFlow](https://github.com/eksllbrs-xx/orderflow-ecommerce-api). React 19 + TypeScript, served by nginx in front of the API.

> **Work in progress.** Admin sign-in and the first sales figure work end to end against the real OrderFlow API. The charts and tables come next. This README will be completed with the full feature list, screenshots and design notes.

## Run it

Needs Docker. Builds OrderFlow from its GitHub repository at a pinned commit.

```bash
cp .env.example .env        # then replace every change-me value
docker compose up --build
```

Open http://localhost:8081 and sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from your `.env`.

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
