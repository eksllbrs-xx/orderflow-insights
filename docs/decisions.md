# Design decisions

Short records of the choices that shape this project: the context, the decision, and what it costs.

## ADR-001: Aggregate on the server, in SQL

**Context.** A dashboard could fetch orders through OrderFlow's existing list endpoints and add them up in the browser. That moves every order over the network, gets slower as the shop grows, and puts business rules (what counts as a sale) in JavaScript.

**Decision.** OrderFlow gets read-only report endpoints, and each one is a single aggregate SQL query backed by an index. The browser receives finished figures.

**Consequences.** The rules live next to the data and are tested against real MySQL. The dashboard stays thin. OrderFlow has to change, so the work is done on a branch and its existing tests must keep passing.

## ADR-002: A sale counts when the order is paid; a refund counts when it is refunded

**Context.** Counting an order on the day it was created would include orders that never get paid, and moving a refunded sale out of its original day would change past figures after the fact.

**Decision.** Sales are read from the `order_history` row where the order became `Paid`, and refunds from the row where it became `Refunded`, each on its own day. Net sales = sales − refunds.

**Consequences.** Past days never change. A refund can land in a later period than its sale, which is how bookkeeping treats it too, and the dashboard says so.

## ADR-003: Days in the shop's time zone, converted by MySQL

**Context.** Timestamps are stored in UTC, but a Manila shop's "Monday" runs from 16:00 UTC Sunday. Grouping by the UTC date would put evening sales on the wrong day.

**Decision.** The range limits are converted to UTC in C# with `TimeZoneInfo`, so the `WHERE` clause can use the index. Grouping by day uses `DATE(CONVERT_TZ(AtUtc, '+00:00', @zone))` with the named zone (`Asia/Manila` by default). This needs MySQL's time-zone tables. The official MySQL image loads them at initialisation; this was checked on `mysql:8.4`, where `CONVERT_TZ` also handled a New York daylight-saving date correctly. Some managed MySQL services don't load them, so the readiness check runs `CONVERT_TZ` with the configured zone and reports the API not ready if it returns `NULL`, instead of letting reports silently come back empty.

**Consequences.** Any IANA zone works, daylight saving included, with no date arithmetic in the application. A server without time-zone tables needs them loaded (`mysql_tzinfo_to_sql`) before the reports work, and the readiness check makes that visible.

## ADR-004: One origin: nginx serves the app and proxies `/api`

**Context.** If the dashboard ran on its own origin, OrderFlow would need a CORS policy, and the browser would make an extra preflight request for every authorised call.

**Decision.** nginx serves the built files and forwards `/api/*` to OrderFlow. In development, Vite's dev server does the same.

**Consequences.** OrderFlow needs no CORS changes, and the Content-Security-Policy can restrict requests to `'self'`. Deployment is one container in front of the API.

**Client addresses.** OrderFlow rate-limits sign-in per client IP address. At first it saw only nginx's address, so every admin shared one sign-in limit, and one person guessing passwords could lock the others out for the window. Fixed in OrderFlow ([ADR-011](https://github.com/eksllbrs-xx/orderflow-ecommerce-api/blob/main/docs/decisions.md#adr-011-trust-x-forwarded-for-only-from-configured-proxies)): nginx gets a fixed address on the stack's network (`DASHBOARD_IP`), and OrderFlow believes `X-Forwarded-For` from that address only, using the last entry, which nginx wrote. Checked on the running stack with the default limit of 10: after 10 failed sign-ins from one machine, each sending a made-up `X-Forwarded-For`, the 11th got `429`, while a second client's sign-in still got its normal answer. With the previous OrderFlow version that second client got `429` too.

## ADR-005: Token in memory, backed by `sessionStorage`

**Context.** OrderFlow issues 60-minute access tokens with no refresh tokens. Keeping the token only in memory signs the admin out on every page reload. `localStorage` keeps it across browser restarts and is readable by any script on the page.

**Decision.** Keep the token in memory and in `sessionStorage`, which is per tab and cleared when the tab closes. A strict CSP (no inline scripts, no third-party origins) reduces the main risk, XSS. Signing out clears both.

**Consequences.** A reload keeps the admin signed in; closing the tab signs them out. An httpOnly cookie would be safer against XSS, but it would need OrderFlow to issue cookies and add CSRF protection, which is out of scope. This is noted as a future improvement.

## ADR-006: Validate API responses at runtime with Zod

**Context.** TypeScript types disappear at runtime. If the API changed a field name, the dashboard would still compile and would show `NaN` or empty charts without any error.

**Decision.** Every response is parsed with a Zod schema, and the TypeScript types are inferred from those schemas, so one definition gives both.

**Consequences.** A contract change fails loudly, in the panel that hit it. The cost is a small dependency and a few microseconds per response.

## ADR-007: Demo data generated through OrderFlow's domain model

**Context.** A dashboard needs months of history to be worth looking at. Inserting rows with raw SQL could create data that OrderFlow itself would never produce (an order shipped before it was paid).

**Decision.** A small console tool in OrderFlow (`tools/OrderFlow.DemoData`) creates products and orders through the domain classes, passing a past "now" for each step, so every status change follows the real rules. It runs only with an explicit flag, refuses non-local databases, and marks its data as demo data (product SKUs start with `DEMO-`, customers use `@demo.invalid` emails).

**Consequences.** Demo data is realistic and valid. README screenshots use it and say so. It is never run against a real shop.

## ADR-008: Chart colours from a validated palette; the chart library loads on demand

**Context.** Recharts made the bundle almost twice as large (135 → 255 KB gzipped), and colour is the easiest thing in a chart to get wrong for colour-blind readers and in dark mode.

**Decision.** The two series (net sales, refunds) use the first two slots of a categorical palette checked with a colour-vision simulator on both the light and the dark surface; each scheme has its own selected values, not an automatic inversion. Every chart has a legend and a table view, and good/bad changes carry ▲/▼ as well as colour. The dashboard and the chart are split into chunks that load after sign-in and when the chart is drawn.

**Consequences.** Sign-in needs about 132 KB gzipped of JavaScript; the dashboard adds about 9 KB and the chart about 115 KB, which loads while the cards and tables already show. The orange series is below 3:1 against white, which the legend and the table view make up for. Chart colours live in two places (CSS tokens for HTML, hex values for SVG attributes) and must be changed together.

