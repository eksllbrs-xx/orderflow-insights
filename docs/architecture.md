# OrderFlow Insights: architecture

## 1. System overview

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
        REP[/api/admin/reports/*<br/>new, admin only, read-only/]
    end
    REP -->|one aggregate query per report| DB[(MySQL 8.4)]
    O --> R[(Redis<br/>product cache)]
```

- The dashboard is a static single-page app. nginx serves it **and** forwards `/api` to OrderFlow, so the browser only ever talks to one origin: no CORS configuration is needed in OrderFlow, and the CSP can say `connect-src 'self'` (ADR-004).
- All counting happens in MySQL. A screen needs five small requests that return at most ~400 rows together (ADR-001).
- Reports are new, read-only endpoints in OrderFlow, next to the data and its rules. They change nothing in the existing features.

## 2. How a figure is defined

| Figure | Definition |
|---|---|
| Gross sales (day) | Sum of `orders.Total` for orders whose `order_history` row with `To = 'Paid'` falls on that day (shop time zone) |
| Refunds (day) | Sum of `orders.Total` for orders whose `To = 'Refunded'` row falls on that day |
| Net sales | Gross sales − refunds |
| Paid orders | Count of `To = 'Paid'` rows in the range |
| Average order value | Gross sales ÷ paid orders (null when there are none) |
| Top products | Per product: units and net line totals from paid orders, minus lines of orders refunded in the range |
| Orders by status | Current status of orders **created** in the range |
| Low stock | Active products with `StockOnHand ≤ threshold`, with units sold (paid, not refunded) in the last 30 days |

Sales count when the order is paid, and refunds count on their own day (ADR-002). A refund can therefore fall in a later range than its sale, as in real bookkeeping, and the figures for a past day never change. A late payment on an expired or cancelled order is not a sale (that order never became Paid) and is not counted.

## 3. Report API (added to OrderFlow)

All endpoints require the admin role. Dates are `yyyy-MM-dd` in the shop time zone, inclusive. Money is a JSON number with two decimals, in PHP.

| Method | Path | Returns |
|---|---|---|
| GET | `/api/admin/reports/summary?from&to` | `{ range, timeZone, currency, current: Totals, previous: Totals }` where `Totals = { grossSales, refunds, netSales, paidOrders, refundedOrders, averageOrderValue }` |
| GET | `/api/admin/reports/sales-by-day?from&to` | `{ range, timeZone, currency, days: [{ date, paidOrders, grossSales, refunds, netSales }] }` with one row per day, zeros included |
| GET | `/api/admin/reports/top-products?from&to&by=NetSales\|Units&limit=10` | `{ range, items: [{ productId, sku, name, units, netSales, share }] }` |
| GET | `/api/admin/reports/orders-by-status?from&to` | `{ range, counts: [{ status, orders }] }` with every status listed, zeros included |
| GET | `/api/admin/reports/low-stock?threshold=5` | `{ threshold, items: [{ productId, sku, name, category, stockOnHand, unitsSoldLast30Days }] }` |

Errors: `400` ProblemDetails for a bad range (from after to, more than 366 days, bad date, bad `by` or `limit`), `401` without a token, `403` for customers.

### Indexes added by a new migration

| Index | For |
|---|---|
| `order_history (To, AtUtc, OrderId)` | Paid / refunded events in a time range (summary, sales by day, top products) |
| `orders (CreatedUtc)` | Orders by status for orders created in the range |

Query plans were checked with `EXPLAIN ANALYZE` on the demo data set when the reports were added; timings are in [performance](performance.md).

## 4. Data model used by the reports

```mermaid
erDiagram
    ORDERS ||--|{ ORDER_LINES : contains
    ORDERS ||--|{ ORDER_HISTORY : "status changes"
    PRODUCTS ||--o{ ORDER_LINES : "sold as"

    ORDERS { char36 Id PK; char36 CustomerId; varchar20 Status; decimal12_2 Total; datetime6 CreatedUtc }
    ORDER_HISTORY { bigint Id PK; char36 OrderId FK; varchar20 From; varchar20 To; datetime6 AtUtc }
    ORDER_LINES { char36 OrderId FK; char36 ProductId; varchar Sku; varchar Name; decimal10_2 UnitPrice; int Quantity }
    PRODUCTS { char36 Id PK; varchar Sku UK; varchar Name; varchar Category; decimal10_2 Price; int StockOnHand; bool IsActive }
```

These tables already exist in OrderFlow; the reports only read them. Order lines keep the SKU, name and price at the time of sale, so top products are reported as sold, even if the product was renamed or repriced later.

## 5. Dashboard design

```mermaid
flowchart TB
    URL["URL ?from&to"] --> Page[DashboardPage]
    Page --> KPI[KpiCards] & Chart[SalesChart + table + CSV] & Top[TopProducts] & Status[OrdersByStatus] & Low[LowStock]
    KPI & Chart & Top & Status & Low --> Q[TanStack Query hooks]
    Q --> C[api client<br/>adds token, maps 401 → sign-in]
    C --> Z[Zod schemas<br/>validate every response]
```

- **State:** the date range lives in the URL; server data lives in TanStack Query's cache (keyed by report and range); the token lives in an auth context backed by `sessionStorage`. There is no global store, because nothing else needs one.
- **Panels are independent:** each has its own query, skeleton, empty state and error with retry, so one failing report doesn't blank the page.
- **Boundary validation:** every response goes through a Zod schema. A mismatch is reported as an error in that panel ("Unexpected response from the server"), not drawn as `NaN` (ADR-006).
- **Formatting** is pure functions (`formatPeso`, `formatChange`, `rangeFromPreset`), unit-tested, including the "previous period was zero" case and Manila dates.

## 6. Folder structure

```
orderflow-insights/
  src/
    main.tsx  App.tsx  routes.tsx
    api/          # fetch client, Zod schemas, one hook per report
    auth/         # AuthProvider, RequireAdmin, SignInPage
    dashboard/    # DashboardPage and one folder per panel
    components/   # DateRangePicker, Panel (loading / empty / error), shared table styles
    lib/          # format.ts, dateRange.ts, change.ts, csv.ts (pure, unit-tested), chartColors.ts
    styles/       # global.css (design tokens for light and dark)
  test/           # MSW handlers and test setup
  e2e/            # Playwright specs (real browser, real API, axe checks)
  nginx/          # server config template (/api proxy) and security headers
  Dockerfile  compose.yaml  .env.example
  docs/           # requirements, architecture, decisions, performance, screenshots
```

In OrderFlow, the new code goes in `src/OrderFlow.Api/Features/Reports/` (endpoints, queries, contracts), a migration for the indexes, `tests/OrderFlow.IntegrationTests/ReportTests.cs`, and `tools/OrderFlow.DemoData/` (the demo-data generator).

## 7. Development plan

| Step | Milestone | Done when | Example commits |
|---|---|---|---|
| 1 | **Report API in OrderFlow** (branch `feat/reports`) | Five endpoints, index migration, integration tests with hand-computed figures and time-zone edges, demo-data generator; OrderFlow's existing 150 tests still pass | `feat(reports): sales by day in the shop time zone` · `perf(reports): index status changes by time` |
| 2 | **Dashboard skeleton** | Vite + strict TypeScript, oxlint, Vitest, sign-in with admin check and expiry handling, nginx + Compose running the whole stack, CI | `feat(auth): admin sign-in with redirect back` · `ci: lint, type-check and test` |
| 3 | **Panels** | Date range in the URL, KPI cards, sales chart with table and CSV, top products, orders by status, low stock; component tests with mocked HTTP | `feat(dashboard): KPI cards with change vs previous period` |
| 4 | **End-to-end and quality** | Playwright tests against the real stack in CI, axe checks, measured bundle size and query timings | `test(e2e): admin sees sales for the chosen range` |
| 5 | **Docs and review** | README with real screenshots of generated demo data, ADRs, review | `docs: write README` |
