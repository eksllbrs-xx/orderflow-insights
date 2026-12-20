import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '../api/client'
import { summarySchema } from '../api/reports'
import { useAuth } from '../auth/useAuth'
import { formatDate, formatPeso } from '../lib/format'
import styles from './DashboardPage.module.css'

export function DashboardPage() {
  const { session, signOut, withToken } = useAuth()
  const summary = useQuery({
    queryKey: ['summary', 'default'],
    queryFn: ({ signal }) => withToken((token) => apiRequest('/api/admin/reports/summary', summarySchema, { token, signal })),
  })

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <h1 className={styles.brand}>OrderFlow Insights</h1>
        <div className={styles.account}>
          <span>
            Signed in as <strong>{session?.user.fullName}</strong>
          </span>
          <button type="button" className={styles.signOut} onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      </header>

      <main className={styles.main}>
        {summary.isPending && <p aria-busy="true">Loading sales…</p>}
        {summary.isError && (
          <p role="alert">
            Could not load sales. {summary.error.message}{' '}
            <button type="button" onClick={() => summary.refetch()}>
              Retry
            </button>
          </p>
        )}
        {summary.isSuccess && (
          <p>
            Net sales from {formatDate(summary.data.range.from)} to {formatDate(summary.data.range.to)} (
            {summary.data.range.timeZone}): <strong>{formatPeso(summary.data.current.netSales)}</strong>
          </p>
        )}
      </main>
    </div>
  )
}
