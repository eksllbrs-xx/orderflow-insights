import type { CSSProperties } from 'react'
import type { OrderStatus } from '../api/reports'
import { useOrdersByStatus } from '../api/useReports'
import { Panel } from '../components/Panel'
import type { DateRange } from '../lib/dateRange'
import { formatCount, formatShare } from '../lib/format'
import styles from './Panels.module.css'

const LABELS: Record<OrderStatus, string> = {
  PendingPayment: 'Pending payment',
  Paid: 'Paid',
  Shipped: 'Shipped',
  Delivered: 'Delivered',
  Cancelled: 'Cancelled',
  Expired: 'Expired',
  PaymentFailed: 'Payment failed',
  Refunded: 'Refunded',
}

/**
 * Orders created in the range by their current status (FR-11): one bar per status, in the order an
 * order moves through them, with its count printed at the end. Drawn as a table, so the figures
 * are readable without the bars.
 */
export function OrdersByStatus({ range }: { range: DateRange }) {
  const query = useOrdersByStatus(range)

  return (
    <Panel
      title="Orders by status"
      subtitle={query.data ? `${formatCount(query.data.totalOrders)} orders created in the range, by status now` : 'Orders created in the range, by status now'}
      query={query}
      isEmpty={(data) => data.totalOrders === 0}
      empty="No orders were created in this range."
    >
      {(data) => {
        const max = Math.max(...data.counts.map((c) => c.orders))
        return (
          <table className={styles.bars}>
            <caption className="visually-hidden">Orders by current status</caption>
            <thead className="visually-hidden">
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Orders</th>
                <th scope="col">Share of orders</th>
              </tr>
            </thead>
            <tbody>
              {data.counts.map(({ status, orders }) => (
                <tr key={status}>
                  <th scope="row">{LABELS[status]}</th>
                  <td className={styles.barCell}>
                    <span className={styles.track}>
                      <span className={styles.bar} style={{ '--ratio': max === 0 ? 0 : orders / max } as CSSProperties} />
                      <span className={styles.barValue}>{formatCount(orders)}</span>
                    </span>
                  </td>
                  <td className={styles.barShare}>{formatShare(orders / data.totalOrders)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      }}
    </Panel>
  )
}
