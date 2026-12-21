import AxeBuilder from '@axe-core/playwright'
import { test as base, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { SESSION_FILE, SESSION_KEY } from './env'

type Fixtures = {
  /** A page that starts signed in as the admin (the session from global-setup). */
  signedIn: Page
}

export const test = base.extend<Fixtures>({
  signedIn: async ({ page }, provide) => {
    const session = readFileSync(SESSION_FILE, 'utf8')
    await page.addInitScript(
      ([key, value]) => {
        if (!window.sessionStorage.getItem(key)) window.sessionStorage.setItem(key, value)
      },
      [SESSION_KEY, session] as const,
    )
    await provide(page)
  },
})

export { expect }

/** WCAG 2.2 A and AA rules. Returns the violations in a readable form, so a failure says what and where. */
export async function accessibilityViolations(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  return result.violations.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
}

/** Reads a table's body cells as text, row by row. */
export async function tableRows(page: Page, tableName: RegExp | string) {
  const table = page.getByRole('table', { name: tableName })
  return table.locator('tbody tr').evaluateAll((rows) => rows.map((r) => Array.from(r.querySelectorAll('th, td'), (c) => c.textContent?.trim() ?? '')))
}

/** ₱1,234.50 → 1234.5 */
export function peso(text: string): number {
  return Number(text.replace(/[₱,]/g, ''))
}
