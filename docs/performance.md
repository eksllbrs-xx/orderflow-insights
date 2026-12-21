# Performance: what was measured, and how

Measured on 21 Dec 2026 on a development machine (4 CPU cores, 16 GB RAM), with the whole stack running in
Docker on that machine. These are numbers for this data set on this machine, not a capacity claim.

## Report response times

The stack from `compose.yaml` with the generated demo data: **1,363 orders, 4,682 status changes, 1,987 order
lines**. Each request went through the dashboard's nginx to OrderFlow and MySQL, the way the browser calls it,
with a valid admin token: 5 warm-up calls, then 30 timed calls, one at a time (`curl -w '%{time_total}'`).

| Report | Range | Median | 95th percentile | Response size |
|---|---|---|---|---|
| Summary (with previous period) | 30 days | 7.0 ms | 9.7 ms | 490 B |
| Sales by day | 30 days | 4.9 ms | 6.1 ms | 3.0 KB |
| Sales by day | 366 days (maximum) | 8.7 ms | 12.3 ms | 30.3 KB |
| Top products | 30 days | 6.8 ms | 8.5 ms | 1.6 KB |
| Orders by status | 30 days | 6.1 ms | 8.3 ms | 409 B |
| Low stock | threshold 5 | 7.5 ms | 10.4 ms | 701 B |

What this does **not** show: behaviour under concurrent load, a cold cache, or a database the size of a real
shop's. The query plans were checked separately with `EXPLAIN ANALYZE` when the reports were added to OrderFlow
(see OrderFlow's ADR-010): summary and sales by day read only the matching rows through a covering index,
top products needed a join-order hint to stop it reading every order line ever sold, and orders by status
uses its index for short ranges and, rightly, a scan when the range covers most orders. A full screen is five requests that return at
most about 35 KB together.

## JavaScript sent to the browser

From `npm run build` (Vite 8, minified; gzip sizes as Vite reports them):

| Chunk | Loaded | Size | Gzipped |
|---|---|---|---|
| `index` (React, router, TanStack Query, Zod, sign-in) | first visit | 433 KB | 133 KB |
| `DashboardPage` (panels) | after sign-in | 28 KB | 9.6 KB |
| `SalesLineChart` (Recharts) | when the chart is drawn | 413 KB | 116 KB |
| CSS | first visit / after sign-in | 12 KB | 3.4 KB |

Recharts is most of the chart chunk; it loads in parallel with the reports, so the KPI cards and tables show
before it is ready (ADR-008).
