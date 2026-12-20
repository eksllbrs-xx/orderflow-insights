import { createContext, useContext } from 'react'
import type { Session, SignOutReason } from './session'

export type AuthContextValue = {
  session: Session | null
  /** Set after a sign-out, so the sign-in page can say why. */
  reason: SignOutReason | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: (reason?: SignOutReason) => void
  /** Runs an API call with the current token; a 401 signs the user out with reason "expired". */
  withToken: <T>(call: (token: string) => Promise<T>) => Promise<T>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
