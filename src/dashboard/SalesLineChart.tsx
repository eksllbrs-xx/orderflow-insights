import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import type { SalesByDay, SalesDay } from '../api/reports'
import { useChartColors } from '../lib/chartColors'
import { formatCount, formatDate, formatDayMonth, formatPeso } from '../lib/format'
import styles from './SalesChart.module.css'

const compactPeso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', notation: 'compact', maximumFractionDigits: 1 })

/** Net sales and refunds per day on one money axis, with a crosshair tooltip. Loaded on demand. */
export default function SalesLineChart({ data }: { data: SalesByDay }) {
  const colors = useChartColors()
  const best = data.days.reduce((a, b) => (b.netSales > a.netSales ? b : a))
  const totalNet = data.days.reduce((sum, d) => sum + d.netSales, 0)
  const totalRefunds = data.days.reduce((sum, d) => sum + d.refunds, 0)

  return (
    <figure className={styles.figure}>
      <ul className={styles.legend} aria-hidden="true">
        <li>
          <span className={styles.key} data-series="1" /> Net sales
        </li>
        <li>
          <span className={styles.key} data-series="2" /> Refunds
        </li>
      </ul>
      <div
        className={styles.plot}
        role="img"
        aria-label={`Line chart of net sales and refunds per day. Net sales ${formatPeso(totalNet)}, refunds ${formatPeso(totalRefunds)}. Best day ${formatDate(best.date)} with ${formatPeso(best.netSales)}. Choose Table to read every day.`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data.days} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis
              dataKey="date"
              tickFormatter={formatDayMonth}
              tick={{ fill: colors.ink, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: colors.axis }}
              minTickGap={24}
            />
            <YAxis
              tickFormatter={(v: number) => compactPeso.format(v)}
              tick={{ fill: colors.ink, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip content={(props) => <DayTooltip {...props} />} cursor={{ stroke: colors.axis, strokeWidth: 1 }} isAnimationActive={false} />
            <Line
              type="linear"
              dataKey="netSales"
              name="Net sales"
              stroke={colors.series1}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={false}
              activeDot={{ r: 4, fill: colors.series1, stroke: colors.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Line
              type="linear"
              dataKey="refunds"
              name="Refunds"
              stroke={colors.series2}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={false}
              activeDot={{ r: 4, fill: colors.series2, stroke: colors.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

function DayTooltip({ active, payload }: TooltipContentProps) {
  const day = payload?.[0]?.payload as SalesDay | undefined
  if (!active || !day) return null
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipDate}>{formatDate(day.date)}</p>
      <dl>
        <div>
          <dt>
            <span className={styles.lineKey} data-series="1" /> Net sales
          </dt>
          <dd>{formatPeso(day.netSales)}</dd>
        </div>
        <div>
          <dt>
            <span className={styles.lineKey} data-series="2" /> Refunds
          </dt>
          <dd>{formatPeso(day.refunds)}</dd>
        </div>
        <div>
          <dt>Paid orders</dt>
          <dd>{formatCount(day.paidOrders)}</dd>
        </div>
      </dl>
    </div>
  )
}

