import { adminCredentials } from './env'
import { expect, test } from './fixtures'

test('a signed-out admin is sent to sign-in and comes back to the view they opened', async ({ page }) => {
  const { email, password } = adminCredentials()
  await page.goto('/?from=2026-12-01&to=2026-12-07')

  await expect(page).toHaveURL(/\/sign-in\?next=/)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toHaveText('The email or password is wrong.')

  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page).toHaveURL('/?from=2026-12-01&to=2026-12-07')
  await expect(page.getByRole('button', { name: /Date range/ })).toContainText('1 – 7 Dec 2026')
  await expect(page.getByRole('region', { name: 'Sales totals', exact: true })).toContainText('Net sales')

  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/sign-in/)
  await page.goto('/')
  await expect(page).toHaveURL(/\/sign-in/) // the session is gone, not just hidden
})

test('a customer account is refused', async ({ page, request }) => {
  // A fresh customer, registered through OrderFlow's own API.
  const customer = { email: `e2e-customer-${Date.now()}@example.test`, password: 'Customer-Pass-123', fullName: 'E2E Customer' }
  const registered = await request.post('/api/auth/register', { data: customer })
  expect(registered.status()).toBe(201)

  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(customer.email)
  await page.getByLabel('Password').fill(customer.password)
  await page.getByRole('button', { name: 'Sign in' }).click()

  await expect(page.getByRole('alert')).toHaveText('This dashboard is for shop admins. Sign in with an admin account.')
  await expect(page).toHaveURL(/\/sign-in/)
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0)
})

test('a token OrderFlow no longer accepts ends the session with a notice', async ({ signedIn: page }) => {
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Sales totals', exact: true })).toContainText('₱')

  // Swap in a token OrderFlow never issued, as if it had been revoked, then reload.
  await page.evaluate(() => {
    const key = 'orderflow-insights.session'
    const session = JSON.parse(sessionStorage.getItem(key) ?? '{}') as Record<string, unknown>
    sessionStorage.setItem(key, JSON.stringify({ ...session, token: 'not-a-real-token' }))
  })
  await page.reload()

  await expect(page.getByRole('status')).toHaveText('Your session ended. Sign in again to continue where you were.')
  await expect(page).toHaveURL(/\/sign-in\?next=/)
})
