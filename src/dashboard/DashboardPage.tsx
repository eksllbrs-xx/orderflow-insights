import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { DEFAULT_LOW_STOCK_THRESHOLD, MAX_LOW_STOCK_THRESHOLD } from '../api/reports'
import { useSummary } from '../api/useReports'
import { useAuth } from '../auth/useAuth'
import { DateRangePicker } from '../components/DateRangePicker'
import { rangeFromParams, todayIn, type DateRange } from '../lib/dateRange'
import { KpiCards } from './KpiCards'
import { LowStock } from './LowStock'
import { OrdersByStatus } from './OrdersByStatus'
import { SalesChart } from './SalesChart'
import { TopProducts } from './TopProducts'
import styles from './DashboardPage.module.css'

/** Until OrderFlow has answered, presets use its default time zone; after that, the one it reports. */
const DEFAULT_TIME_ZONE = 'Asia/Manila'

export function DashboardPage() {
  const { session, signOut } = useAuth()
  const [params, setParams] = useSearchParams()

  const [zone, setZone] = useState(DEFAULT_TIME_ZONE)
  const today = todayIn(zone)
  const { range, invalid } = rangeFromParams(params, today)
  // Same query as the KPI cards (shared cache, no extra request): it tells us the shop's time zone.
  const reportedZone = useSummary(range).data?.range.timeZone
  if (reportedZone && reportedZone !== zone) setZone(reportedZone) // adjusts state during render (no effect needed)
  const threshold = thresholdFrom(params.get('threshold'))

  const setRange = useCallback(
    (next: DateRange) =>
      setParams((p) => {
        const updated = new URLSearchParams(p)
        updated.set('from', next.from)
        updated.set('to', next.to)
        return updated
      }),
    [setParams],
  )

  const setThreshold = useCallback(
    (next: number) =>
      // replace: typing a number is not a step the back button should walk through
      setParams(
        (p) => {
          const updated = new URLSearchParams(p)
          if (next === DEFAULT_LOW_STOCK_THRESHOLD) updated.delete('threshold')
          else updated.set('threshold', String(next))
          return updated
        },
        { replace: true },
      ),
    [setParams],
  )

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
        <div className={styles.filters}>
          <DateRangePicker range={range} today={today} onChange={setRange} />
          <p className={styles.zone}>
            Days in {zone} time. Sales count on the day of payment, refunds on the day of refund.
            {range.to === today && ' Today is not over yet, so its figures are so far.'}
          </p>
        </div>
        {invalid && (
          <p className={styles.notice} role="status">
            The link had a date range that could not be used, so this shows the last 30 days.
          </p>
        )}

        <KpiCards range={range} />
        <div className={styles.grid}>
          <SalesChart range={range} today={today} />
          <div className={styles.column}>
            <TopProducts range={range} />
          </div>
          <div className={styles.column}>
            <OrdersByStatus range={range} />
            <LowStock threshold={threshold} onThresholdChange={setThreshold} />
          </div>
        </div>
      </main>
    </div>
  )
}

function thresholdFrom(value: string | null): number {
  const n = Number(value)
  return value !== null && Number.isInteger(n) && n >= 0 && n <= MAX_LOW_STOCK_THRESHOLD ? n : DEFAULT_LOW_STOCK_THRESHOLD
}
