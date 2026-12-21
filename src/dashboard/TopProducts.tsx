import { useState } from 'react'
import { TOP_PRODUCTS_ORDERS, type TopProductsOrder } from '../api/reports'
import { useTopProducts } from '../api/useReports'
import { Panel } from '../components/Panel'
import { ScrollArea } from '../components/ScrollArea'
import table from '../components/Table.module.css'
import type { DateRange } from '../lib/dateRange'
import { formatCount, formatPeso, formatShare } from '../lib/format'
import styles from './Panels.module.css'

const LABELS: Record<TopProductsOrder, string> = { NetSales: 'Net sales', Units: 'Units' }

/** The ten best-selling products in the range, by net sales or by units (FR-11). */
export function TopProducts({ range }: { range: DateRange }) {
  const [by, setBy] = useState<TopProductsOrder>('NetSales')
  const query = useTopProducts(range, by)

  return (
    <Panel
      title="Top products"
      subtitle="Paid orders, minus orders refunded in the range"
      query={query}
      isEmpty={(data) => data.items.length === 0}
      empty="No sales in this range."
      actions={
        <div className={styles.toggle} role="group" aria-label="Rank by">
          {TOP_PRODUCTS_ORDERS.map((option) => (
            <button key={option} type="button" aria-pressed={by === option} onClick={() => setBy(option)}>
              {LABELS[option]}
            </button>
          ))}
        </div>
      }
    >
      {(data) => (
        <ScrollArea label="Top products table">
          <table className={table.table}>
            <caption className="visually-hidden">Top products by {LABELS[data.by].toLowerCase()}</caption>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Units</th>
                <th scope="col">Net sales</th>
                <th scope="col">Share</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.productId}>
                  <th scope="row">
                    <span className={table.name}>{item.name}</span>
                    <span className={table.sku}>{item.sku}</span>
                  </th>
                  <td>{formatCount(item.units)}</td>
                  <td>{formatPeso(item.netSales)}</td>
                  <td>{item.share === null ? '—' : formatShare(item.share)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      )}
    </Panel>
  )
}
