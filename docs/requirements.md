# OrderFlow Insights: requirements

## 1. Problem

[OrderFlow](https://github.com/eksllbrs-xx/orderflow-ecommerce-api) is an e-commerce API: customers check out, pay, and admins ship and refund. An admin has no way to see how the shop is doing without querying MySQL by hand: how much it sold this week, whether refunds are rising, which products sell, and what is about to run out of stock.

OrderFlow Insights is a **web dashboard for shop admins**, built with React and TypeScript, backed by new **read-only report endpoints in OrderFlow** that do the counting in SQL.

## 2. Objectives

- Answer the four questions an admin asks most, on one screen: *How much did we sell? Is it going up or down? What sells? What will run out?*
- Show a typed frontend that is correct about money, time zones, loading, errors and access, not only good-looking.
- Keep the heavy work on the server: the browser receives a few dozen aggregated rows, never every order.

## 3. Users

| User | Needs |
|---|---|
| Shop admin | Signs in with an existing OrderFlow admin account; picks a date range; reads totals, trends and lists; shares a link to the same view |
| Customer | Has no access: a customer account is refused at sign-in on the dashboard and gets `403` from every report endpoint |

## 4. Functional requirements

### Report API (added to OrderFlow, admin only)
- FR-1 **Summary** for a date range: net sales, gross sales, refunds, paid orders, average order value, and the same figures for the previous period of equal length, so the change can be shown.
- FR-2 **Sales by day**: one row per day in the range, including days with no sales (zeros), with paid orders, gross sales, refunds and net sales.
- FR-3 **Top products** in the range by net sales (or by units), with units sold and share of net sales; limit 5–50, default 10.
- FR-4 **Orders by status** for orders created in the range (pending payment, paid, shipped, delivered, cancelled, expired, payment failed, refunded).
- FR-5 **Low stock**: active products with stock at or below a threshold (default 5), lowest first, with units sold in the last 30 days to show which matter.
- FR-6 Business rules:
  - A sale counts on the day the order became **Paid** (from the status history), not the day it was created. A refund counts on the day it was **refunded**, so past days never change after the fact.
  - "A day" is a calendar day in the shop's time zone (`Asia/Manila` by default, configurable), not UTC.
  - Money is `decimal` in PHP, rounded only for display.
  - Ranges are inclusive dates; at most 366 days; `from` must not be after `to`. Errors are RFC 9457 ProblemDetails, like the rest of OrderFlow.

### Dashboard (new React app)
- FR-7 **Sign-in** with OrderFlow's existing login. Only admins get in; a customer sees "This dashboard is for admins". When the token expires, the next request returns to sign-in with a message, and the user lands back on the same view after signing in.
- FR-8 **Date range**: presets (last 7, 30 and 90 days, this month, last month) and a custom range. The range lives in the URL (`?from=…&to=…`), so a view can be bookmarked or shared and the browser's back button works.
- FR-9 **KPI cards**: net sales, paid orders, average order value, refunds, each with the change against the previous period (▲/▼ and %), with "—" instead of a percentage when the previous period was zero.
- FR-10 **Sales chart**: net sales per day, with refunds shown separately; hovering a day shows its figures. The same data is available as an accessible table and as a CSV download.
- FR-11 **Top products** table and **orders by status** chart; **low-stock** list with the threshold adjustable.
- FR-12 Every panel handles **loading** (skeletons), **empty** ("No sales in this range") and **error** (message + retry) on its own, so one failing panel doesn't blank the page.
- FR-13 Amounts and dates are formatted for the Philippines (`₱1,234.50`, `20 Dec 2026`), and the dashboard states the time zone the figures use.

### Demo data
- FR-14 A **demo-data generator** fills a local OrderFlow database with clearly labelled sample products and orders spread over the last 120 days (including refunds, cancellations and low stock), so the dashboard has something to show. It refuses to run unless explicitly pointed at a local or test database, and screenshots in the README say they use generated data.

## 5. Non-functional requirements

| ID | Area | Requirement |
|---|---|---|
| NFR-1 | Correctness | Report figures are tested against hand-computed expectations on a real MySQL database, including time-zone boundaries (an order paid at 23:30 Manila time on the last day is in range; one paid at 00:30 the next day is not) |
| NFR-2 | Performance | Each report is a single aggregate query backed by an index; the browser receives at most ~400 rows per screen. Query timings on the demo data set are measured and reported, not guessed |
| NFR-3 | Security | Admin-only endpoints and screens; the token is kept in memory and `sessionStorage` (not `localStorage`) and sent only to OrderFlow; the dashboard is served with a Content-Security-Policy; no secrets in the frontend bundle |
| NFR-4 | Accessibility | Keyboard-usable, visible focus, labelled controls, colour not the only signal (▲/▼ as well as green/red), a table alternative for every chart; checked with axe in end-to-end tests |
| NFR-5 | Type safety | TypeScript `strict`; API responses validated at the boundary so a contract change fails loudly instead of rendering `NaN` |
| NFR-6 | Testing | OrderFlow: integration tests for each report against real MySQL. Dashboard: unit tests for formatting and date logic, component tests with mocked HTTP, and end-to-end tests in a real browser against the real API |
| NFR-7 | Delivery | One `docker compose up` runs MySQL, Redis, OrderFlow and the dashboard (served by nginx, which also forwards `/api` to OrderFlow, so no CORS changes are needed); CI runs all tests on every push |
| NFR-8 | Cost | Free, open-source tools only; nothing to sign up for |

## 6. Tech stack

| Part | Choice | Why |
|---|---|---|
| Report API | C# / ASP.NET Core 10 minimal APIs, EF Core + raw SQL for aggregates, MySQL 8.4 | Lives in OrderFlow next to the data; aggregates are clearer and faster as SQL than as LINQ over entities |
| Frontend | React 19, TypeScript (strict), Vite | The most common frontend stack in job listings; Vite gives fast builds with little configuration |
| Data fetching | TanStack Query | Caching, retries, loading and error states per panel, without hand-written effects |
| Routing | React Router | URL-driven state for the date range and sign-in redirects |
| Charts | Recharts | Declarative React charts, small API, good enough accessibility hooks; a table alternative is added for each chart anyway |
| Validation | Zod | Checks API responses at runtime and gives their TypeScript types from one definition |
| Styling | CSS Modules with CSS custom properties | No design-system dependency; keeps the bundle small and the styles readable |
| Tests | xUnit + Testcontainers (API); Vitest, Testing Library, MSW (components); Playwright + axe (end-to-end) | Each layer tested where it is cheapest; end-to-end runs against the real stack |
| Serving | nginx (Docker) | Static files, `/api` proxy, security headers |

Versions are pinned during implementation from the current releases.

## 7. Out of scope

- Editing anything from the dashboard (shipping, refunds, stock): OrderFlow's API already does that; the dashboard is read-only.
- Real-time updates (figures refresh when the range changes or on a manual refresh).
- Forecasting, cohorts, customer analytics and multi-currency.
- Refresh tokens (OrderFlow issues 60-minute access tokens; the dashboard asks the admin to sign in again).
- Public hosting.
