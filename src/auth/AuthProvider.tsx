import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { login, me } from '../api/auth'
import { UnauthorizedError } from '../api/client'
import { NotAnAdminError } from './errors'
import { clearSession, loadSession, saveSession, type Session, type SignOutReason } from './session'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(() => loadSession())
  const [reason, setReason] = useState<SignOutReason | null>(null)

  const signOut = useCallback(
    (why: SignOutReason = 'signed-out') => {
      clearSession()
      queryClient.clear() // no figures from this session stay in memory
      setSession(null)
      setReason(why)
    },
    [queryClient],
  )

  const signIn = useCallback(async (email: string, password: string) => {
    const token = await login(email, password)
    const user = await me(token.accessToken)
    if (user.role !== 'Admin') throw new NotAnAdminError()

    const next: Session = { token: token.accessToken, expiresAt: Date.parse(token.expiresUtc), user }
    saveSession(next)
    setSession(next)
    setReason(null)
  }, [])

  // Sign out when the token expires, rather than waiting for the next request to fail.
  useEffect(() => {
    if (!session) return
    const timer = window.setTimeout(() => signOut('expired'), Math.max(0, session.expiresAt - Date.now()))
    return () => window.clearTimeout(timer)
  }, [session, signOut])

  const withToken = useCallback(
    async <T,>(call: (token: string) => Promise<T>) => {
      if (!session) throw new UnauthorizedError()
      try {
        return await call(session.token)
      } catch (error) {
        if (error instanceof UnauthorizedError) signOut('expired')
        throw error
      }
    },
    [session, signOut],
  )

  const value = useMemo(() => ({ session, reason, signIn, signOut, withToken }), [session, reason, signIn, signOut, withToken])
  return <AuthContext value={value}>{children}</AuthContext>
}
