import { lazy, Suspense, useState } from 'react'
import type { SalesDay } from '../api/reports'
import { useSalesByDay } from '../api/useReports'
import { Panel, Skeleton } from '../components/Panel'
import { downloadCsv, toCsv, type CsvColumn } from '../lib/csv'
import type { DateRange } from '../lib/dateRange'
import { formatCount, formatDate, formatPeso, formatRange } from '../lib/format'
import { ScrollArea } from '../components/ScrollArea'
import table from '../components/Table.module.css'
import panels from './Panels.module.css'
import styles from './SalesChart.module.css'

const csvColumns: CsvColumn<SalesDay>[] = [
  { header: 'Date', value: (d) => d.date },
  { header: 'Paid orders', value: (d) => d.paidOrders },
  { header: 'Gross sales (PHP)', value: (d) => d.grossSales },
  { header: 'Refunds (PHP)', value: (d) => d.refunds },
  { header: 'Net sales (PHP)', value: (d) => d.netSales },
]

// Recharts is most of the bundle's weight: load it only when the chart is drawn, so sign-in and the
// other panels do not wait for it.
const SalesLineChart = lazy(() => import('./SalesLineChart'))

/** Net sales and refunds per day, as a chart or a table, with a CSV download (FR-10). */
export function SalesChart({ range, today }: { range: DateRange; today: string }) {
  const query = useSalesByDay(range)
  const [view, setView] = useState<'chart' | 'table'>('chart')

  return (
    <Panel
      title="Sales by day"
      subtitle={
        query.data
          ? `${formatRange(query.data.range.from, query.data.range.to)} · ${query.data.range.timeZone} · day of payment${query.data.range.to === today ? ' · today so far' : ''}`
          : undefined
      }
      query={query}
      className={styles.wide}
      skeleton={<Skeleton height="18rem" />}
      isEmpty={(data) => data.days.every((d) => d.paidOrders === 0 && d.refunds === 0)}
      empty="No sales in this range."
      actions={
        <>
          <div className={panels.toggle} role="group" aria-label="Show as">
            <button type="button" aria-pressed={view === 'chart'} onClick={() => setView('chart')}>
              Chart
            </button>
            <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>
              Table
            </button>
          </div>
          <button
            type="button"
            className={styles.download}
            disabled={!query.data}
            onClick={() => query.data && downloadCsv(`sales-by-day_${query.data.range.from}_${query.data.range.to}.csv`, toCsv(query.data.days, csvColumns))}
          >
            Download CSV
          </button>
        </>
      }
    >
      {(data) =>
        view === 'chart' ? (
          <Suspense fallback={<Skeleton height="18rem" />}>
            <SalesLineChart data={data} />
          </Suspense>
        ) : (
          <SalesTable days={data.days} />
        )
      }
    </Panel>
  )
}

function SalesTable({ days }: { days: SalesDay[] }) {
  const total = days.reduce(
    (t, d) => ({ paidOrders: t.paidOrders + d.paidOrders, grossSales: t.grossSales + d.grossSales, refunds: t.refunds + d.refunds, netSales: t.netSales + d.netSales }),
    { paidOrders: 0, grossSales: 0, refunds: 0, netSales: 0 },
  )
  return (
    <ScrollArea label="Sales by day table" className={table.scroll}>
      <table className={table.table}>
        <caption className="visually-hidden">Sales by day</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Paid orders</th>
            <th scope="col">Gross sales</th>
            <th scope="col">Refunds</th>
            <th scope="col">Net sales</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{formatDate(d.date)}</th>
              <td>{formatCount(d.paidOrders)}</td>
              <td>{formatPeso(d.grossSales)}</td>
              <td>{formatPeso(d.refunds)}</td>
              <td>{formatPeso(d.netSales)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{formatCount(total.paidOrders)}</td>
            <td>{formatPeso(total.grossSales)}</td>
            <td>{formatPeso(total.refunds)}</td>
            <td>{formatPeso(total.netSales)}</td>
          </tr>
        </tfoot>
      </table>
    </ScrollArea>
  )
}
