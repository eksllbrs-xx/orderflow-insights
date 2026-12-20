import { useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { signInErrorMessage } from './errors'
import { safeNextPath } from './nextPath'
import { useAuth } from './useAuth'
import styles from './SignInPage.module.css'

export function SignInPage() {
  const { session, reason, signIn } = useAuth()
  const [params] = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const next = safeNextPath(params.get('next'))
  if (session) return <Navigate to={next} replace />

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setPending(true)
    setError(null)
    try {
      await signIn(String(form.get('email') ?? '').trim(), String(form.get('password') ?? ''))
    } catch (e) {
      setError(signInErrorMessage(e))
    } finally {
      setPending(false)
    }
  }

  return (
    <main className={styles.page}>
      <form className={styles.card} onSubmit={onSubmit} aria-describedby={error ? 'sign-in-error' : undefined}>
        <h1 className={styles.title}>OrderFlow Insights</h1>
        <p className={styles.lead}>Sign in with your OrderFlow admin account.</p>

        {reason === 'expired' && !error && (
          <p className={styles.notice} role="status">
            Your session ended. Sign in again to continue where you were.
          </p>
        )}
        {error && (
          <p id="sign-in-error" className={styles.error} role="alert">
            {error}
          </p>
        )}

        <label className={styles.field}>
          <span>Email</span>
          <input name="email" type="email" autoComplete="username" required autoFocus />
        </label>
        <label className={styles.field}>
          <span>Password</span>
          <input name="password" type="password" autoComplete="current-password" required />
        </label>

        <button className={styles.submit} type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
