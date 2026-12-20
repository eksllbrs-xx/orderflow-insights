import { z } from 'zod'
import { userSchema } from '../api/auth'

/** A signed-in admin: the access token, when it expires, and who it belongs to. */
export const sessionSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.number(), // epoch milliseconds
  user: userSchema,
})

export type Session = z.infer<typeof sessionSchema>

/** Why the user is on the sign-in page, shown as a message there. */
export type SignOutReason = 'signed-out' | 'expired'

const KEY = 'orderflow-insights.session'

/**
 * The session lives in sessionStorage (ADR-005): it survives a reload but not closing the tab, and is
 * never shared with other tabs or kept on disk like localStorage.
 */
export function loadSession(now = Date.now()): Session | null {
  const raw = sessionStorage.getItem(KEY)
  if (!raw) return null

  try {
    const parsed = sessionSchema.safeParse(JSON.parse(raw))
    if (parsed.success && parsed.data.expiresAt > now) return parsed.data
  } catch {
    // Corrupt value: treat as signed out.
  }
  sessionStorage.removeItem(KEY)
  return null
}

export function saveSession(session: Session) {
  sessionStorage.setItem(KEY, JSON.stringify(session))
}

export function clearSession() {
  sessionStorage.removeItem(KEY)
}
