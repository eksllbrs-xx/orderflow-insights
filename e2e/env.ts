/** The admin the stack seeds (SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in .env). */
export function adminCredentials() {
  const email = process.env.E2E_ADMIN_EMAIL
  const password = process.env.E2E_ADMIN_PASSWORD
  if (!email || !password) throw new Error('Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to the admin the stack seeds.')
  return { email, password }
}

export const SESSION_FILE = 'e2e/.auth/session.json'
export const SESSION_KEY = 'orderflow-insights.session' // src/auth/session.ts
