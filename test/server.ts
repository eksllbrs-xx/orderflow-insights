import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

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

export const summaryBody = {
  range: { from: '2026-11-21', to: '2026-12-20', days: 30, timeZone: 'Asia/Manila', currency: 'PHP' },
  previousRange: { from: '2026-10-22', to: '2026-11-20', days: 30, timeZone: 'Asia/Manila', currency: 'PHP' },
  current: { grossSales: 125000.5, refunds: 2500, netSales: 122500.5, paidOrders: 100, refundedOrders: 2, averageOrderValue: 1250.01 },
  previous: { grossSales: 100000, refunds: 0, netSales: 100000, paidOrders: 80, refundedOrders: 0, averageOrderValue: 1250 },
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
  http.get('*/api/admin/reports/summary', ({ request }) => {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') ?? ''
    if (token !== ADMIN.token) return problem(401, 'Unauthorized')
    return HttpResponse.json(summaryBody)
  }),
]

export const server = setupServer(...handlers)
