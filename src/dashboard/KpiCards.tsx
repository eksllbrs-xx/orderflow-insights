import { useSummary } from '../api/useReports'
import type { SalesTotals } from '../api/reports'
import { Skeleton } from '../components/Panel'
import { errorText } from '../components/errorText'
import { directionOf, formatChange, percentChange } from '../lib/change'
import type { DateRange } from '../lib/dateRange'
import { formatCount, formatPeso, formatRange } from '../lib/format'
import styles from './KpiCards.module.css'

type Kpi = {
  label: string
  value: (t: SalesTotals) => number | null
  format: (n: number) => string
  /** Whether a rise is good news (refunds going up is not). */
  upIsGood: boolean
}

const KPIS: Kpi[] = [
  { label: 'Net sales', value: (t) => t.netSales, format: formatPeso, upIsGood: true },
  { label: 'Paid orders', value: (t) => t.paidOrders, format: formatCount, upIsGood: true },
  { label: 'Average order value', value: (t) => t.averageOrderValue, format: formatPeso, upIsGood: true },
  { label: 'Refunds', value: (t) => t.refunds, format: formatPeso, upIsGood: false },
]

/** The four headline figures with their change against the previous period of the same length (FR-9). */
export function KpiCards({ range }: { range: DateRange }) {
  const summary = useSummary(range)

  if (summary.isError) {
    return (
      <div className={styles.error} role="alert">
        {errorText(summary.error)}{' '}
        <button type="button" onClick={() => void summary.refetch()}>
          Try again
        </button>
      </div>
    )
  }

  const data = summary.data
  return (
    <section aria-label="Sales totals" className={`${styles.grid} ${summary.isPlaceholderData ? styles.refreshing : ''}`} aria-busy={summary.isFetching}>
      {KPIS.map((kpi) => {
        if (!data) {
          return (
            <article key={kpi.label} className={styles.card}>
              <h2 className={styles.label}>{kpi.label}</h2>
              <Skeleton lines={2} />
            </article>
          )
        }
        const current = kpi.value(data.current)
        const previous = kpi.value(data.previous)
        const change = percentChange(current, previous)
        const direction = directionOf(change)
        const tone = direction === null || direction === 'flat' ? 'neutral' : (direction === 'up') === kpi.upIsGood ? 'good' : 'bad'
        const versus = formatRange(data.previousRange.from, data.previousRange.to)

        return (
          <article key={kpi.label} className={styles.card}>
            <h2 className={styles.label}>{kpi.label}</h2>
            <p className={styles.value}>{current === null ? '—' : kpi.format(current)}</p>
            <p className={`${styles.change} ${styles[tone]}`} data-tone={tone}>
              <span>{formatChange(change)}</span> <span className={styles.versus}>vs {versus}</span>
              {previous !== null && <span className="visually-hidden"> (was {kpi.format(previous)})</span>}
            </p>
          </article>
        )
      })}
    </section>
  )
}
