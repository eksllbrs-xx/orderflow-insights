import { readFile } from 'node:fs/promises'
import { rangeFromPreset, todayIn } from '../src/lib/dateRange'
import { expect, peso, tableRows, test } from './fixtures'

// The stack holds generated demo data for the last 120 days, so every recent range has sales.
const today = todayIn('Asia/Manila')

test.beforeEach(async ({ signedIn: page }) => {
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Sales totals', exact: true })).toContainText('₱')
})

test('the default view is the last 30 days in Manila time, and the panels agree with each other', async ({ signedIn: page }) => {
  const last30 = rangeFromPreset('last-30', today)
  await expect(page.getByRole('button', { name: /Date range/ })).toContainText('Last 30 days')

  const sales = page.getByRole('region', { name: 'Sales by day', exact: true })
  await sales.getByRole('button', { name: 'Table' }).click()
  const days = await tableRows(page, 'Sales by day')
  expect(days).toHaveLength(30)

  // The table's days add up to the KPI card: two reports, one set of numbers.
  const netFromDays = days.reduce((sum, row) => sum + peso(row[4] ?? ''), 0)
  const kpi = page.getByRole('region', { name: 'Sales totals', exact: true }).getByRole('article').filter({ hasText: 'Net sales' })
  const netKpi = peso((await kpi.getByText(/^₱/).first().textContent()) ?? '')
  expect(netFromDays).toBeCloseTo(netKpi, 2)
  expect(netKpi).toBeGreaterThan(0)

  const firstDay = new Date(`${last30.from}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
  expect(days[0]?.[0]).toBe(firstDay)
})

test('a preset changes the URL and every panel, and the back button returns', async ({ signedIn: page }) => {
  const last7 = rangeFromPreset('last-7', today)
  const status = page.getByRole('region', { name: 'Orders by status', exact: true })
  const before = await status.getByText(/orders created in the range/).textContent()

  await page.getByRole('button', { name: /Date range/ }).click()
  await page.getByRole('button', { name: 'Last 7 days', exact: true }).click()

  await expect(page).toHaveURL(`/?from=${last7.from}&to=${last7.to}`)
  await expect(status.getByText(/orders created in the range/)).not.toHaveText(before ?? '')
  await page.getByRole('region', { name: 'Sales by day', exact: true }).getByRole('button', { name: 'Table' }).click()
  await expect(page.getByRole('table', { name: 'Sales by day' }).locator('tbody tr')).toHaveCount(7)

  await page.goBack()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('button', { name: /Date range/ })).toContainText('Last 30 days')
})

test('a custom range is checked before it is used', async ({ signedIn: page }) => {
  await page.getByRole('button', { name: /Date range/ }).click()
  await page.getByLabel('From', { exact: true }).fill('2026-12-10')
  await page.getByLabel('To', { exact: true }).fill('2026-12-01')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page.getByRole('alert')).toHaveText('The start date must be on or before the end date.')

  await page.getByLabel('To', { exact: true }).fill('2026-12-12')
  await page.getByRole('button', { name: 'Apply' }).click()
  await expect(page).toHaveURL('/?from=2026-12-10&to=2026-12-12')
  await expect(page.getByRole('region', { name: 'Sales by day', exact: true })).toContainText('10 – 12 Dec 2026')
})

test('sales by day downloads as CSV, one line per day', async ({ signedIn: page }) => {
  const last30 = rangeFromPreset('last-30', today)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download CSV' }).click()
  const file = await download

  expect(file.suggestedFilename()).toBe(`sales-by-day_${last30.from}_${last30.to}.csv`)
  const lines = (await readFile(await file.path(), 'utf8')).replace('\uFEFF', '').trimEnd().split('\r\n')
  expect(lines[0]).toBe('Date,Paid orders,Gross sales (PHP),Refunds (PHP),Net sales (PHP)')
  expect(lines).toHaveLength(31)
  expect(lines[1]).toMatch(new RegExp(`^${last30.from},\\d+,[\\d.]+,[\\d.]+,-?[\\d.]+$`))
})

test('top products rank by units on request', async ({ signedIn: page }) => {
  const top = page.getByRole('region', { name: 'Top products', exact: true })
  await top.getByRole('button', { name: 'Units' }).click()
  await expect(page.getByRole('table', { name: 'Top products by units' })).toBeVisible()

  const units = (await tableRows(page, 'Top products by units')).map((row) => Number(row[1]?.replace(',', '')))
  expect(units.length).toBeGreaterThan(0)
  expect(units).toEqual([...units].sort((a, b) => b - a))
})

test('the low-stock threshold filters the list and stays in the URL', async ({ signedIn: page }) => {
  const low = page.getByRole('region', { name: 'Low stock', exact: true })
  await expect(low.getByRole('table')).toBeVisible()

  await low.getByLabel('Stock at or below').fill('0')
  await expect(page).toHaveURL(/threshold=0/)
  await expect(page.getByRole('table', { name: 'Products with 0 or fewer in stock' })).toBeVisible()
  for (const row of await tableRows(page, 'Products with 0 or fewer in stock')) expect(row[2]).toContain('Out of stock')

  await page.reload()
  await expect(low.getByLabel('Stock at or below')).toHaveValue('0')
})
