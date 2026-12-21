import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { renderSignedIn } from '../../test/renderApp'
import { fixtures, problem, requests, server } from '../../test/server'
import { rangeFromPreset, todayIn } from '../lib/dateRange'

const RANGE = '/?from=2026-11-21&to=2026-12-20' // the range the fixtures were recorded for

const panel = (name: string) => screen.getByRole('region', { name })
const sent = (report: string) => requests.filter((u) => u.pathname.endsWith(`/reports/${report}`)).map((u) => u.search)

describe('KPI cards', () => {
  it('shows each figure with its change against the previous period, coloured by whether it is good news', async () => {
    renderSignedIn(RANGE)
    const totals = await screen.findByRole('region', { name: 'Sales totals' })
    await within(totals).findByText('₱438,933.00')

    const card = (label: string) => within(totals).getByRole('heading', { name: label }).closest('article')!
    // Net sales 438,933 vs 367,739 → +19.4%: good.
    expect(card('Net sales')).toHaveTextContent('₱438,933.00▲ 19.4% vs 22 Oct – 20 Nov 2026')
    expect(within(card('Net sales')).getByText(/▲ 19.4%/).closest('p')).toHaveAttribute('data-tone', 'good')
    expect(card('Paid orders')).toHaveTextContent('332▲ 11.0%')
    expect(card('Average order value')).toHaveTextContent('₱1,418.85▲ 11.3%')
    // Refunds 32,126.50 vs 13,290 → +141.7%: up, and bad news.
    expect(card('Refunds')).toHaveTextContent('₱32,126.50▲ 141.7%')
    expect(within(card('Refunds')).getByText(/▲ 141.7%/).closest('p')).toHaveAttribute('data-tone', 'bad')
  })

  it('shows — when the previous period had nothing to compare with', async () => {
    const previous = { grossSales: 0, refunds: 0, netSales: 0, paidOrders: 0, refundedOrders: 0, averageOrderValue: null }
    server.use(http.get('*/api/admin/reports/summary', () => HttpResponse.json({ ...fixtures.summary, previous })))
    renderSignedIn(RANGE)

    const totals = await screen.findByRole('region', { name: 'Sales totals' })
    await within(totals).findByText('₱438,933.00')
    expect(within(totals).getAllByText('—')).toHaveLength(4)
    expect(within(totals).getByText('₱438,933.00').closest('article')!.querySelector('[data-tone]')).toHaveAttribute('data-tone', 'neutral')
  })
})

describe('date range', () => {
  it('asks every dated report for the range in the URL', async () => {
    renderSignedIn('/?from=2026-12-01&to=2026-12-07')
    await screen.findByText('Laptop backpack')

    for (const report of ['summary', 'sales-by-day', 'orders-by-status']) expect(sent(report)).toContain('?from=2026-12-01&to=2026-12-07')
    expect(sent('top-products')).toContain('?from=2026-12-01&to=2026-12-07&by=NetSales&limit=10')
    expect(sent('low-stock')).toEqual(['?threshold=5'])
  })

  it('applies a preset, puts it in the URL, and the back button returns to the previous range', async () => {
    const { router, user } = renderSignedIn(RANGE)
    await screen.findByText('Laptop backpack')
    const today = todayIn('Asia/Manila')
    const last7 = rangeFromPreset('last-7', today)

    await user.click(screen.getByRole('button', { name: /Date range/ }))
    await user.click(screen.getByRole('button', { name: 'Last 7 days' }))

    expect(router.state.location.search).toBe(`?from=${last7.from}&to=${last7.to}`)
    await waitFor(() => expect(sent('sales-by-day')).toContain(`?from=${last7.from}&to=${last7.to}`))
    expect(screen.getByRole('button', { name: /Date range/ })).toHaveTextContent('Last 7 days')

    await router.navigate(-1)
    expect(router.state.location.search).toBe('?from=2026-11-21&to=2026-12-20')
  })

  it('checks a custom range before using it', async () => {
    const { router, user } = renderSignedIn(RANGE)
    await screen.findByText('Laptop backpack')

    await user.click(screen.getByRole('button', { name: /Date range/ }))
    const from = screen.getByLabelText('From')
    const to = screen.getByLabelText('To')
    await user.clear(from)
    await user.type(from, '2026-12-10')
    await user.clear(to)
    await user.type(to, '2026-12-01')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(screen.getByRole('alert')).toHaveTextContent('The start date must be on or before the end date.')
    expect(router.state.location.search).toBe('?from=2026-11-21&to=2026-12-20')

    await user.clear(to)
    await user.type(to, '2026-12-15')
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(router.state.location.search).toBe('?from=2026-12-10&to=2026-12-15')
    expect(screen.queryByLabelText('From')).not.toBeInTheDocument() // the picker closed
  })

  it('says so when a link has a broken range, and shows the last 30 days instead', async () => {
    renderSignedIn('/?from=2026-12-01&to=someday')
    const last30 = rangeFromPreset('last-30', todayIn('Asia/Manila'))

    expect(await screen.findByRole('status')).toHaveTextContent('The link had a date range that could not be used')
    await waitFor(() => expect(sent('summary')).toEqual([`?from=${last30.from}&to=${last30.to}`]))
  })
})

describe('sales by day', () => {
  it('draws the chart and offers every day as a table, with totals that match the summary', async () => {
    const { user } = renderSignedIn(RANGE)
    const sales = await waitFor(() => panel('Sales by day'))

    expect(await within(sales).findByRole('img', { name: /Line chart of net sales and refunds per day. Net sales ₱438,933.00/ })).toBeInTheDocument()
    expect(within(sales).getByText('21 Nov – 20 Dec 2026 · Asia/Manila · day of payment')).toBeInTheDocument()

    await user.click(within(sales).getByRole('button', { name: 'Table' }))
    const rows = within(sales).getAllByRole('row')
    expect(rows).toHaveLength(1 + 30 + 1) // header, one row per day, total
    expect(rows[1]).toHaveTextContent('21 Nov 202613₱21,411.00₱0.00₱21,411.00')
    expect(rows.at(-1)).toHaveTextContent('Total332₱471,059.50₱32,126.50₱438,933.00')
  })

  it('downloads the days as CSV with plain numbers', async () => {
    let blob: Blob | undefined
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
      blob = b as Blob
      return 'blob:test'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('sales-by-day_2026-11-21_2026-12-20.csv')
    })
    const { user } = renderSignedIn(RANGE)
    const sales = await waitFor(() => panel('Sales by day'))
    await within(sales).findByRole('img')

    await user.click(within(sales).getByRole('button', { name: 'Download CSV' }))

    expect(click).toHaveBeenCalledOnce()
    const lines = (await blob!.text()).replace('\uFEFF', '').split('\r\n')
    expect(lines[0]).toBe('Date,Paid orders,Gross sales (PHP),Refunds (PHP),Net sales (PHP)')
    expect(lines[3]).toBe('2026-11-23,11,27553.5,4244,23309.5')
    expect(lines).toHaveLength(1 + 30 + 1) // header, 30 days, and the empty string after the last CRLF
  })

  it('says when there were no sales instead of drawing a flat line', async () => {
    const days = fixtures.salesByDay.days.map((d) => ({ ...d, paidOrders: 0, grossSales: 0, refunds: 0, netSales: 0 }))
    server.use(http.get('*/api/admin/reports/sales-by-day', () => HttpResponse.json({ ...fixtures.salesByDay, days })))
    renderSignedIn(RANGE)

    expect(await within(await waitFor(() => panel('Sales by day'))).findByText('No sales in this range.')).toBeInTheDocument()
  })
})

describe('other panels', () => {
  it('ranks top products by net sales or by units', async () => {
    const { user } = renderSignedIn(RANGE)
    const top = await waitFor(() => panel('Top products'))
    const firstRow = () => within(top).getAllByRole('row')[1]

    await waitFor(() => expect(firstRow()).toHaveTextContent('Laptop backpackDEMO-PACK-0131₱77,469.0017.7%'))
    await user.click(within(top).getByRole('button', { name: 'Units' }))

    await waitFor(() => expect(firstRow()).toHaveTextContent('Gel pen set (5)DEMO-PEN-0191₱13,559.00'))
    expect(sent('top-products')).toContain('?from=2026-11-21&to=2026-12-20&by=Units&limit=10')
    expect(within(top).getByRole('button', { name: 'Units' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('lists every order status with its count and share', async () => {
    renderSignedIn(RANGE)
    const status = await waitFor(() => panel('Orders by status'))

    await within(status).findByText('423 orders created in the range, by status now')
    const row = (name: string) => within(status).getByRole('rowheader', { name }).closest('tr')!
    expect(row('Delivered')).toHaveTextContent('Delivered25159.3%')
    expect(row('Pending payment')).toHaveTextContent('Pending payment00.0%')
    expect(within(status).getAllByRole('rowheader')).toHaveLength(8)
  })

  it('marks out-of-stock products in words, and refetches when the threshold changes', async () => {
    const { router, user } = renderSignedIn(RANGE)
    const low = await waitFor(() => panel('Low stock'))

    await within(low).findByText('Gel pen set (5)')
    expect(within(low).getByRole('rowheader', { name: /Gel pen set/ }).closest('tr')).toHaveTextContent('Out of stock')
    expect(within(low).getByRole('rowheader', { name: /LED desk lamp/ }).closest('tr')).toHaveTextContent('2 left')

    const input = within(low).getByLabelText('Stock at or below')
    await user.clear(input)
    await user.type(input, '0')

    await waitFor(() => expect(router.state.location.search).toContain('threshold=0'))
    await waitFor(() => expect(within(low).queryByText('LED desk lamp')).not.toBeInTheDocument())
    expect(sent('low-stock')).toEqual(['?threshold=5', '?threshold=0'])
  })

  it('refuses a threshold out of range without asking the API', async () => {
    const { user } = renderSignedIn(RANGE)
    const low = await waitFor(() => panel('Low stock'))
    await within(low).findByText('Gel pen set (5)')

    const input = within(low).getByLabelText('Stock at or below')
    await user.clear(input)
    await user.type(input, '20000')

    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(within(low).getByText('Enter a whole number from 0 to 10,000.')).toBeInTheDocument()
    await new Promise((r) => setTimeout(r, 500)) // longer than the input's pause
    expect(sent('low-stock')).toEqual(['?threshold=5'])
  })
})

describe('failures stay in their panel', () => {
  it('shows an error with a retry in the failing panel only', async () => {
    let fail = true
    server.use(http.get('*/api/admin/reports/top-products', () => (fail ? problem(503, 'Service Unavailable') : HttpResponse.json(fixtures.topProducts))))
    const { user } = renderSignedIn(RANGE)

    const top = await waitFor(() => panel('Top products'))
    expect(await within(top).findByRole('alert')).toHaveTextContent('This report could not be loaded. Service Unavailable')
    expect(await within(panel('Orders by status')).findByText('Delivered')).toBeInTheDocument()
    expect(within(panel('Low stock')).getByText('Gel pen set (5)')).toBeInTheDocument()

    fail = false
    await user.click(within(top).getByRole('button', { name: 'Try again' }))
    expect(await within(top).findByText('Laptop backpack')).toBeInTheDocument()
  })

  it('reports a response of the wrong shape as a server problem, not as NaN', async () => {
    const current = { ...fixtures.summary.current, netSales: '438933.00' }
    server.use(http.get('*/api/admin/reports/summary', () => HttpResponse.json({ ...fixtures.summary, current })))
    renderSignedIn(RANGE)

    expect(await screen.findByText(/Unexpected response from the server/)).toBeInTheDocument()
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument()
    expect(await within(panel('Top products')).findByText('Laptop backpack')).toBeInTheDocument()
  })
})
