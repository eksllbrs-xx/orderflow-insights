import { accessibilityViolations, expect, test } from './fixtures'

// axe checks what can be checked automatically (contrast, names, roles, structure); keyboard use is
// covered by the tests that drive the page with the keyboard below.
for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme })

    test('sign-in page', async ({ page }) => {
      await page.goto('/sign-in')
      await expect(page.getByRole('heading', { name: 'OrderFlow Insights' })).toBeVisible()
      expect(await accessibilityViolations(page)).toEqual([])
    })

    test('dashboard, chart and table views, date picker open', async ({ signedIn: page }) => {
      await page.goto('/')
      await expect(page.locator('.recharts-line').first()).toBeVisible()
      await expect(page.getByRole('table', { name: /Top products/ })).toBeVisible()
      expect(await accessibilityViolations(page)).toEqual([])

      await page.getByRole('region', { name: 'Sales by day', exact: true }).getByRole('button', { name: 'Table' }).click()
      await page.getByRole('button', { name: /Date range/ }).click()
      expect(await accessibilityViolations(page)).toEqual([])
    })
  })
}

test('on a phone, where tables scroll sideways, every scrolling area can be reached by keyboard', async ({ signedIn: page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('table', { name: /Top products/ })).toBeVisible()
  await expect(page.getByRole('table', { name: /Products with/ })).toBeVisible()
  expect(await accessibilityViolations(page)).toEqual([])
})

test('the date range can be changed with the keyboard alone', async ({ signedIn: page }) => {
  await page.goto('/')
  const picker = page.getByRole('button', { name: /Date range/ })
  await picker.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Last 7 days', exact: true })).toBeVisible()

  await page.keyboard.press('Tab') // first preset
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/from=.*&to=/)
  await expect(picker).toBeFocused() // focus returns to the button

  await page.keyboard.press('Enter')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Last 7 days', exact: true })).toBeHidden()
  await expect(picker).toBeFocused()
})
