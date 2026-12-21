# OrderFlow Insights

[![CI](https://github.com/eksllbrs-xx/orderflow-insights/actions/workflows/ci.yml/badge.svg)](https://github.com/eksllbrs-xx/orderflow-insights/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-e2e-2EAD33?logo=playwright&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

A sales dashboard for shop admins: how much the shop sold, whether that is going up or down, what sells, and what is about to run out. It is a React + TypeScript app on top of the admin reports API of [OrderFlow](https://github.com/eksllbrs-xx/orderflow-ecommerce-api), my ASP.NET Core e-commerce API, and it runs together with it from one `docker compose up`.

> **Project status: complete.** Sign-in, date ranges, the four KPI cards, the sales chart with table and CSV, top products, orders by status and low stock, all tested with component tests and with end-to-end tests in a real browser against the real API. Trade-offs are listed under [design decisions](#design-decisions-and-trade-offs).

![The dashboard in light mode, showing 30 days of generated demo data](docs/screenshots/dashboard-light.png)

<sub>All figures in the screenshots come from generated demo data, not a real shop.</sub>

## Overview

OrderFlow handles checkout, payments, shipping and refunds, but an admin had no way to see how the shop is doing without querying MySQL by hand. This project adds two things:

1. **Five read-only report endpoints in OrderFlow** (summary, sales by day, top products, orders by status, low stock), each a single SQL aggregate over the order history. They live in the OrderFlow repository, merged through [pull request #1](https://github.com/eksllbrs-xx/orderflow-ecommerce-api/pull/1).
2. **This dashboard**, which shows those reports for any range of days and is careful about the parts that are easy to get wrong in a frontend: money, time zones, loading and error states, stale tokens, accessibility and what happens when the API answers something unexpected.

It is for the admin of a small online shop in the Philippines: amounts are in pesos and days are Manila calendar days (configurable).

### What it demonstrates

| Problem | Approach | Design note |
|---|---|---|
| A refund changes last month's sales figures | A sale counts on the day it was paid, a refund on the day it was refunded, so past days never change | [ADR-002](docs/decisions.md#adr-002-a-sale-counts-when-the-order-is-paid-a-refund-counts-when-it-is-refunded) |
| "Today" depends on the server's time zone | Days are counted in the shop's time zone by MySQL; the dashboard shows which zone and marks today as "so far" | [ADR-003](docs/decisions.md#adr-003-days-in-the-shops-time-zone-converted-by-mysql) |
| Shipping every order to the browser | All counting happens in SQL; a full screen is five requests of about 35 KB together | [ADR-001](docs/decisions.md#adr-001-aggregate-on-the-server-in-sql), [performance](docs/performance.md) |
| The API changes shape and the chart draws `NaN` | Every response is validated with Zod; a mismatch shows an error in that panel only | [ADR-006](docs/decisions.md#adr-006-validate-api-responses-at-runtime-with-zod) |
| CORS, preflight requests and a loose CSP | nginx serves the app and proxies `/api`, so the browser talks to one origin and the CSP allows only `'self'` | [ADR-004](docs/decisions.md#adr-004-one-origin-nginx-serves-the-app-and-proxies-api) |
| Where to keep the token | In memory, backed by `sessionStorage`, never `localStorage`; a rejected token returns to sign-in with a message | [ADR-005](docs/decisions.md#adr-005-token-in-memory-backed-by-sessionstorage) |
| A chart only some people can read | Validated colour palette for light and dark, a table view of the same data, ▲/▼ as well as colour, axe checks in CI | [ADR-008](docs/decisions.md#adr-008-chart-colours-from-a-validated-palette-the-chart-library-loads-on-demand) |
| An empty database makes a dull demo | Demo orders are generated through OrderFlow's own domain model, so they obey its rules | [ADR-007](docs/decisions.md#adr-007-demo-data-generated-through-orderflows-domain-model) |

## Features

- **Admin sign-in** with OrderFlow's existing accounts. A customer account is refused ("This dashboard is for shop admins. Sign in with an admin account."), and too many attempts get a "try again in N seconds" message. An expired or revoked token sends the admin back to sign-in with a notice, and after signing in they land on the view they were on.
- **Date range in the URL** (`?from=2026-11-22&to=2026-12-21`): presets for the last 7, 30 and 90 days, this month and last month, or a custom range. A view can be bookmarked or shared, and the back button works. A link with an unusable range falls back to the last 30 days and says so.
- **KPI cards**: net sales, paid orders, average order value and refunds, each compared with the previous period of the same length (▲ 11.5% vs 23 Oct – 21 Nov 2026).
- **Sales by day**: a line chart of net sales and refunds with a tooltip per day, a table view with totals, and a CSV download.
- **Top products** by net sales or by units, with each product's share of net sales.
- **Orders by status** for the orders created in the range, with counts and shares.
- **Low stock**: active products at or below an adjustable threshold, with units sold in the last 30 days, so the ones that matter stand out.
- **Every panel stands alone**: its own loading skeleton, empty state, and error with a "Try again" button, so one failing report doesn't blank the page. While a new range loads, the old figures stay on screen, dimmed.
- **Light and dark mode** following the system setting, and a layout that works on a phone.

### Business rules

| Rule | Where it shows |
|---|---|
| A sale counts on the day the order became **Paid**, a refund on the day it was **Refunded** | Note under the date picker; chart subtitle "day of payment" |
| A day is a calendar day in the shop's time zone (`Asia/Manila` by default), taken from the API's response | Note under the date picker; chart subtitle |
| Today is not over, so its figures are marked "so far" | Note under the date picker; chart subtitle "today so far" |
| The comparison is with the previous period of the same length, ending the day before the range starts | "vs 23 Oct – 21 Nov 2026" on every card |
| When the previous figure is zero, the change is "—", not "+∞%" or "+100%" | KPI cards |
| More refunds is bad news: refunds going **up** are shown in red | KPI cards |
| A range is at most 366 days, and cannot end after today | Date picker validation |
| Low-stock threshold is a whole number from 0 to 10,000; the default 5 is left out of the URL | Low-stock panel |
| Money is formatted as pesos (`₱1,409.56`) and dates as `21 Dec 2026` | Everywhere |
| CSV cells that start with `=`, `+`, `-` or `@` are prefixed with `'` so a spreadsheet does not run them as formulas | CSV download |

## Tech stack

| Layer | Technology |
|---|---|
| UI | React 19, TypeScript (strict, `noUncheckedIndexedAccess`), CSS modules |
| Data fetching | TanStack Query 5, a small typed `fetch` client, Zod 4 for runtime validation |
| Routing | React Router |
| Charts | Recharts (loaded on demand) |
| Build and lint | Vite 8, oxlint |
| Unit and component tests | Vitest, Testing Library, jsdom, MSW (mocked HTTP) |
| End-to-end tests | Playwright (Chromium, Firefox, WebKit), axe-core (WCAG 2.2 A/AA) |
| Serving | nginx (unprivileged image) with a Content-Security-Policy and security headers |
| Backend | [OrderFlow](https://github.com/eksllbrs-xx/orderflow-ecommerce-api): ASP.NET Core 10, MySQL 8.4, Redis |
| DevOps | Docker, Docker Compose, GitHub Actions |

Everything is free and open source; nothing needs an account or a subscription.

## Architecture

```mermaid
flowchart LR
    B[Browser<br/>React + TypeScript] -->|"/ (static files)"| N
    B -->|"/api/* + Bearer JWT"| N
    subgraph N[nginx container]
        S[Static build<br/>CSP + security headers]
        P[Reverse proxy]
    end
    P -->|/api/*| O
    subgraph O[OrderFlow API · ASP.NET Core 10]
        AUTH[/api/auth/login/]
        REP[/api/admin/reports/*<br/>admin only, read-only/]
    end
    REP -->|one aggregate query per report| DB[(MySQL 8.4)]
    O --> R[(Redis)]
```

Inside the app, the date range lives in the URL, server data lives in TanStack Query's cache (keyed by report and range), and the token lives in an auth context. Each panel has its own query hook; every response passes through a Zod schema before any component sees it. More in [architecture](docs/architecture.md).

```
orderflow-insights/
  src/
    api/          # fetch client and error types, Zod schemas, one hook per report
    auth/         # AuthProvider, RequireAdmin, SignInPage, session storage
    dashboard/    # DashboardPage, KpiCards, SalesChart, TopProducts, OrdersByStatus, LowStock
    components/   # Panel (loading / empty / error), DateRangePicker, ScrollArea, table styles
    lib/          # dates, % change, CSV, formatting (pure functions, unit-tested), chart colours
    styles/       # global.css: design tokens for light and dark
  test/           # MSW handlers, fixtures recorded from the real API, test setup
  e2e/            # Playwright specs: real browser, real API, axe checks
  nginx/          # server config template (/api proxy) and security headers
  docs/           # requirements, architecture, decisions, performance, screenshots
  Dockerfile  compose.yaml  .env.example
```

## Data model

The dashboard has no database of its own. The reports read four existing OrderFlow tables; the ERD and the exact definition of every figure are in [architecture § 2 and § 4](docs/architecture.md#2-how-a-figure-is-defined).

| Table | Used for | Key points |
|---|---|---|
| `order_history` | When an order was paid or refunded | New index `(To, AtUtc, OrderId)` covers the date-range lookups |
| `orders` | Totals and current status | New index `(CreatedUtc)` for orders by status |
| `order_lines` | Top products | Keeps the SKU, name and price at the time of sale, so a renamed product is reported as sold |
| `products` | Low stock | Only active products; `StockOnHand` has a `>= 0` check constraint in OrderFlow |

## Getting started

### Prerequisites

- Docker with Compose v2. That is all for running it; Node 24 (see `.nvmrc`) is only needed for development.

### Run the whole stack

The compose file builds OrderFlow from its GitHub repository at a pinned commit, so this repository is all you need.

```bash
git clone https://github.com/eksllbrs-xx/orderflow-insights.git
cd orderflow-insights
cp .env.example .env        # then replace every change-me value
docker compose up --build
```

Open http://localhost:8081 and sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from your `.env`.

### Add demo data

A new database is empty. To fill it with generated demo data (12 `DEMO-` products and about 1,400 orders over the last 120 days, including refunds, cancellations and low stock), start the stack once with the `demo` profile:

```bash
docker compose --profile demo up --build
```

The generator is OrderFlow's own tool. It only writes to this stack's MySQL, and does nothing if demo data is already there.

### Configuration

All settings come from `.env` (git-ignored). `.env.example` lists them with safe placeholders.

| Variable | Default in `.env.example` | Purpose |
|---|---|---|
| `DASHBOARD_PORT` | `8081` | Port for the dashboard (nginx) |
| `API_PORT` | `8080` | Port for the OrderFlow API, for development and Swagger |
| `FAKEPAY_PORT` | `8090` | Port for FakePay, OrderFlow's payment simulator |
| `MYSQL_PORT` | `3306` | MySQL, published on 127.0.0.1 only |
| `MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` | `change-me…` | MySQL credentials |
| `JWT_SIGNING_KEY` | `change-me…` | At least 32 random characters (`openssl rand -base64 48`) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | `change-me…` | The admin OrderFlow creates on first start; you sign in with these |
| `FAKEPAY_API_KEY`, `FAKEPAY_WEBHOOK_SECRET` | `change-me…` | Shared by OrderFlow and FakePay (`openssl rand -hex 32`) |
| `REPORTS_TIME_ZONE` | `Asia/Manila` | IANA time zone that decides which day a sale falls on |
| `AUTH_RATE_LIMIT_PER_MINUTE` | `10` | OrderFlow's sign-in limit per client address; raise it only for a test stack |
| `STACK_SUBNET`, `DASHBOARD_IP` | `172.29.240.0/24`, `172.29.240.10` | The stack's Docker network and nginx's fixed address on it, the one proxy OrderFlow trusts to report client addresses. Change both only if the range clashes with one on your machine |

The dashboard itself has one setting: `ORDERFLOW_API_URL`, the address nginx (or the Vite dev server) forwards `/api` to. Compose sets it.

### Develop

Needs Node 24 and an OrderFlow API on http://localhost:8080 (the compose stack publishes one there; set `ORDERFLOW_API_URL` to use another).

```bash
npm install
npm run dev          # http://localhost:5173, /api is proxied to OrderFlow
npm test             # Vitest + Testing Library, API mocked with MSW
npm run lint && npm run typecheck && npm run build
```

## Reports API

The dashboard calls these OrderFlow endpoints (admin role required). Dates are `yyyy-MM-dd` in the shop time zone, inclusive; money is in PHP. With the compose stack running, OrderFlow's interactive API docs are at http://localhost:8080/scalar.

| Method | Path | Returns |
|---|---|---|
| POST | `/api/auth/login` | JWT access token |
| GET | `/api/auth/me` | The signed-in user and role (customers are refused by the dashboard) |
| GET | `/api/admin/reports/summary?from&to` | Totals for the range and for the previous period |
| GET | `/api/admin/reports/sales-by-day?from&to` | One row per day, zeros included |
| GET | `/api/admin/reports/top-products?from&to&by=NetSales\|Units&limit=10` | Top products with units, net sales and share |
| GET | `/api/admin/reports/orders-by-status?from&to` | Every status with its count, zeros included |
| GET | `/api/admin/reports/low-stock?threshold=5` | Active products at or below the threshold |

```bash
curl -s "http://localhost:8081/api/admin/reports/summary?from=2026-11-22&to=2026-12-21" \
  -H "Authorization: Bearer $TOKEN"
```

```json
{
  "range":         { "from": "2026-11-22", "to": "2026-12-21", "days": 30, "timeZone": "Asia/Manila", "currency": "PHP" },
  "previousRange": { "from": "2026-10-23", "to": "2026-11-21", "days": 30, "timeZone": "Asia/Manila", "currency": "PHP" },
  "current":  { "grossSales": 449648.50, "refunds": 32126.50, "netSales": 417522.00, "paidOrders": 319, "refundedOrders": 29, "averageOrderValue": 1409.56 },
  "previous": { "grossSales": 387832.50, "refunds": 13290.00, "netSales": 374542.50, "paidOrders": 302, "refundedOrders": 14, "averageOrderValue": 1284.21 }
}
```

(A real response from the demo stack, formatted.)

Errors are RFC 9457 ProblemDetails: `400` for a bad range (start after end, more than 366 days, a malformed date), `401` without a token and `403` for a customer. Full response shapes: [architecture § 3](docs/architecture.md#3-report-api-added-to-orderflow).

## Testing

| Suite | Count | What it covers |
|---|---|---|
| Unit and component (Vitest) | **71 tests in 9 files** | Date presets and ranges, % change and its "—" rule, CSV escaping, formatting, the API client's error types, the sign-in redirect and session handling; the whole dashboard rendered with HTTP mocked by MSW using responses recorded from the real API: URL ranges, presets and the back button, custom-range validation, CSV contents, empty states, a failing panel isolated with retry, and a response that breaks the contract |
| End-to-end (Playwright + axe) | **15 tests in 3 files, each run in Chromium, Firefox and WebKit** | Real browsers against the real stack, nothing mocked: sign-in, wrong password, a customer refused, a revoked token, sign-out; the table's total equals the KPI card; presets, URLs and the back button; custom ranges; the CSV; ranking by units; the threshold kept after reload; WCAG 2.2 A/AA checks on every screen in light and dark mode, a phone-width check and a keyboard-only range change |

```bash
npm test                                    # unit and component tests

# End-to-end: start the stack with demo data first
npx playwright install chromium firefox webkit   # once
E2E_ADMIN_EMAIL=<SEED_ADMIN_EMAIL> E2E_ADMIN_PASSWORD=<SEED_ADMIN_PASSWORD> npm run e2e
# one browser only: npm run e2e -- --project=firefox
```

A run signs in about 8 times per browser. OrderFlow allows 10 sign-ins a minute per client address, and every test browser runs on the same machine, so it counts as one client: wait a minute between runs, or set `AUTH_RATE_LIMIT_PER_MINUTE` higher in `.env` for a test stack (CI uses 100).

**CI** ([workflow](.github/workflows/ci.yml)) runs on every push and pull request, in two jobs:

1. Lint, type-check, unit and component tests, production build.
2. Builds the whole stack with Docker Compose, checks the security headers and the SPA fallback, signs in as the admin, loads the demo data, checks that the reports show sales, then runs the 15 Playwright tests against it in Chromium, Firefox and WebKit (Safari's engine). On failure it keeps the Playwright report and the container logs.

The report figures themselves are tested in OrderFlow, against a real MySQL database, including orders a minute either side of Manila midnight.

## Performance

Measured on the demo data (1,363 orders) on a 4-core development machine: every report answered in under 9 ms at the median and 12.3 ms at the 95th percentile, through nginx, including the 366-day maximum. The sign-in screen loads 133 KB of gzipped JavaScript; the dashboard code (10 KB) and the chart library (116 KB) load only after sign-in, as separate chunks. Method, limits and bundle details: [performance](docs/performance.md).

## Deployment notes

- The image is a two-stage build: Node 24 builds the app, then `nginx-unprivileged` serves it as a non-root user on port 8080 inside the container, with a health check.
- nginx sends a strict Content-Security-Policy (`default-src 'self'`, no inline scripts), `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, a `Permissions-Policy` and `Cross-Origin-Opener-Policy`. Hashed assets are cached for a year, `index.html` is not cached.
- `ORDERFLOW_API_URL` points the proxy at OrderFlow, so the same image works for any API address.
- The app must be served over HTTPS in production: the token travels in the `Authorization` header. TLS would be handled by whatever sits in front of nginx.
- The compose file is for running it locally; it publishes MySQL only on 127.0.0.1.

## Screenshots

All figures are generated demo data.

| Dark mode | On a phone |
|---|---|
| ![The dashboard in dark mode](docs/screenshots/dashboard-dark.png) | ![The dashboard on a phone-width screen](docs/screenshots/phone.png) |

![The sales chart with a day's tooltip showing net sales, refunds and paid orders](docs/screenshots/sales-chart-tooltip.png)

## Design decisions and trade-offs

The full reasoning is in [design decisions](docs/decisions.md). In short:

- **Count in SQL, not in the browser** (ADR-001). The browser never sees individual orders. The cost is one new endpoint per report in OrderFlow, but those endpoints are small, tested and indexed.
- **Payment day and refund day** (ADR-002). The figures for a past day never change, as in real bookkeeping. The trade-off: a refund can land in a later range than its sale, so a range's net sales can even be negative.
- **Shop time zone, converted by MySQL** (ADR-003), so "Monday" means Monday in Manila for every admin, wherever their browser is.
- **One origin through nginx** (ADR-004). No CORS, a tight CSP. OrderFlow rate-limits sign-in per client address; it believes the address nginx forwards only because nginx has a fixed address that OrderFlow is told to trust ([OrderFlow ADR-011](https://github.com/eksllbrs-xx/orderflow-ecommerce-api/blob/main/docs/decisions.md#adr-011-trust-x-forwarded-for-only-from-configured-proxies)), so each admin has their own limit and a client cannot fake its address. The cost: the stack's Docker network needs a fixed range.
- **Token in `sessionStorage`** (ADR-005). It survives a reload but not closing the tab, and is not shared across tabs. An httpOnly cookie would be safer against XSS, but OrderFlow issues bearer tokens, and the CSP is the main defence here.
- **Runtime validation with Zod** (ADR-006). It costs a little bundle size, and catches a changed API before it draws wrong numbers.
- **Demo data through the domain model** (ADR-007). Slower to generate than SQL inserts, but every order follows OrderFlow's real rules.
- **Validated chart colours, chart loaded on demand** (ADR-008). The orange series is below 3:1 contrast on white, so the legend and the table view carry the meaning too.

## Future improvements

- Sales by category, and a per-product trend when a product is clicked.
- Refresh tokens, so a long session doesn't end in a forced sign-in.
- A load test of the reports with many admins at once, and a much larger generated data set.
- Visual regression tests for the chart in both themes.

## License and author

[MIT](LICENSE) © 2026 Erika Llabres · [GitHub](https://github.com/eksllbrs-xx)

More detail: [requirements](docs/requirements.md) · [architecture](docs/architecture.md) · [design decisions](docs/decisions.md) · [performance](docs/performance.md)
