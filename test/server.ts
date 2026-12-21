import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import lowStock from './fixtures/low-stock.json'
import lowStockOutOfStock from './fixtures/low-stock-out-of-stock.json'
import ordersByStatus from './fixtures/orders-by-status.json'
import salesByDay from './fixtures/sales-by-day.json'
import summary from './fixtures/summary.json'
import topProductsUnits from './fixtures/top-products-units.json'
import topProducts from './fixtures/top-products.json'

/** Test accounts. The API mock below plays OrderFlow's /api/auth endpoints for them. */
export const ADMIN = { email: 'admin@shop.test', password: 'Admin-Password-1', token: 'admin-token' }
export const CUSTOMER = { email: 'ana@shop.test', password: 'Customer-Pass-1', token: 'customer-token' }

const users = {
  [ADMIN.token]: { id: '0193f4b2-0000-7000-8000-000000000001', email: ADMIN.email, fullName: 'Shop Admin', role: 'Admin', createdUtc: '2026-12-01T00:00:00Z' },
  [CUSTOMER.token]: { id: '0193f4b2-0000-7000-8000-000000000002', email: CUSTOMER.email, fullName: 'Ana Cruz', role: 'Customer', createdUtc: '2026-12-01T00:00:00Z' },
}

export function problem(status: number, title: string, detail?: string, headers?: Record<string, string>) {
  return HttpResponse.json({ type: 'about:blank', title, status, detail }, { status, headers: { 'Content-Type': 'application/problem+json', ...headers } })
}

/**
 * Report bodies recorded from the real OrderFlow API on generated demo data (range 21 Nov – 20 Dec 2026),
 * so the mock answers with exactly the shapes and numbers OrderFlow sends.
 */
export const fixtures = { summary, salesByDay, topProducts, topProductsUnits, ordersByStatus, lowStock, lowStockOutOfStock }

/** The last report requests, so tests can check the query string the dashboard sent. */
export const requests: URL[] = []

function admin(request: Request) {
  return request.headers.get('Authorization') === `Bearer ${ADMIN.token}`
}

function report(path: string, body: (url: URL) => unknown) {
  return http.get(`*/api/admin/reports/${path}`, ({ request }) => {
    if (!admin(request)) return problem(401, 'Unauthorized')
    const url = new URL(request.url)
    requests.push(url)
    return HttpResponse.json(body(url) as Record<string, unknown>)
  })
}

export const handlers = [
  http.post('*/api/auth/login', async ({ request }) => {
    const { email, password } = (await request.json()) as { email: string; password: string }
    const account = [ADMIN, CUSTOMER].find((a) => a.email === email && a.password === password)
    if (!account) return problem(401, 'Sign-in failed', 'Invalid email or password.')
    return HttpResponse.json({ accessToken: account.token, expiresUtc: new Date(Date.now() + 3_600_000).toISOString(), tokenType: 'Bearer' })
  }),
  http.get('*/api/auth/me', ({ request }) => {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    const user = users[token]
    return user ? HttpResponse.json(user) : problem(401, 'Unauthorized')
  }),
  report('summary', () => summary),
  report('sales-by-day', () => salesByDay),
  report('top-products', (url) => (url.searchParams.get('by') === 'Units' ? topProductsUnits : topProducts)),
  report('orders-by-status', () => ordersByStatus),
  report('low-stock', (url) => (url.searchParams.get('threshold') === '0' ? lowStockOutOfStock : lowStock)),
]

export const server = setupServer(...handlers)
