import { request, type FullConfig } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { adminCredentials, SESSION_FILE } from './env'

/**
 * Signs in once through the API and saves the session the dashboard keeps in sessionStorage.
 * Most tests start from it, as a reload of a signed-in tab does, instead of signing in each time:
 * OrderFlow allows few sign-ins per minute per client address, and every test browser runs on this
 * machine, so together they count as one client.
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL
  const api = await request.newContext({ baseURL })
  const { email, password } = adminCredentials()

  const login = await api.post('/api/auth/login', { data: { email, password } })
  if (!login.ok()) throw new Error(`Admin sign-in failed: ${login.status()} ${await login.text()}`)
  const { accessToken, expiresUtc } = (await login.json()) as { accessToken: string; expiresUtc: string }

  const me = await api.get('/api/auth/me', { headers: { Authorization: `Bearer ${accessToken}` } })
  const { id, fullName, role } = (await me.json()) as { id: string; fullName: string; role: string }
  if (role !== 'Admin') throw new Error(`${email} is not an admin`)

  await mkdir(dirname(SESSION_FILE), { recursive: true })
  await writeFile(SESSION_FILE, JSON.stringify({ token: accessToken, expiresAt: Date.parse(expiresUtc), user: { id, email, fullName, role } }))
  await api.dispose()
}
