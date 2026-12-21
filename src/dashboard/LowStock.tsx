import { useEffect, useId, useState } from 'react'
import { MAX_LOW_STOCK_THRESHOLD } from '../api/reports'
import { useLowStock } from '../api/useReports'
import { Panel } from '../components/Panel'
import { ScrollArea } from '../components/ScrollArea'
import table from '../components/Table.module.css'
import { formatCount } from '../lib/format'
import styles from './Panels.module.css'

type Props = { threshold: number; onThresholdChange: (threshold: number) => void }

/** Active products at or below a stock threshold, lowest first, with how fast they sell (FR-11). */
export function LowStock({ threshold, onThresholdChange }: Props) {
  const query = useLowStock(threshold)
  const inputId = useId()
  const errorId = useId()
  const [text, setText] = useState(String(threshold))
  const value = Number(text)
  const valid = text.trim() !== '' && Number.isInteger(value) && value >= 0 && value <= MAX_LOW_STOCK_THRESHOLD

  // Follow the URL (back button, shared link): adjust the field during render when the threshold changes.
  const [shown, setShown] = useState(threshold)
  if (shown !== threshold) {
    setShown(threshold)
    setText(String(threshold))
  }

  // Ask for a new list once the admin pauses typing, not on every keystroke.
  useEffect(() => {
    if (!valid || value === threshold) return
    const timer = setTimeout(() => onThresholdChange(value), 400)
    return () => clearTimeout(timer)
  }, [valid, value, threshold, onThresholdChange])

  return (
    <Panel
      title="Low stock"
      subtitle="Active products, lowest stock first · not affected by the date range"
      query={query}
      isEmpty={(data) => data.items.length === 0}
      empty={`No active product has ${threshold} or fewer in stock.`}
      actions={
        <div className={styles.threshold}>
          <label htmlFor={inputId}>Stock at or below</label>
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_LOW_STOCK_THRESHOLD}
            step={1}
            value={text}
            aria-invalid={!valid}
            aria-describedby={valid ? undefined : errorId}
            onChange={(e) => setText(e.target.value)}
          />
          {!valid && (
            <span id={errorId} className={styles.fieldError}>
              Enter a whole number from 0 to {formatCount(MAX_LOW_STOCK_THRESHOLD)}.
            </span>
          )}
        </div>
      }
    >
      {(data) => (
        <ScrollArea label="Low stock table">
          <table className={table.table}>
            <caption className="visually-hidden">Products with {data.threshold} or fewer in stock</caption>
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category</th>
                <th scope="col">In stock</th>
                <th scope="col">Sold, last 30 days</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.productId}>
                  <th scope="row">
                    <span className={table.name}>{item.name}</span>
                    <span className={table.sku}>{item.sku}</span>
                  </th>
                  <td className={styles.left}>{item.category}</td>
                  <td>
                    {/* Icon and words, never colour alone. */}
                    {item.stockOnHand === 0 ? (
                      <span className={`${styles.status} ${styles.critical}`}>
                        <span aria-hidden="true">✕</span> Out of stock
                      </span>
                    ) : (
                      <span className={`${styles.status} ${styles.warning}`}>
                        <span aria-hidden="true">!</span> {formatCount(item.stockOnHand)} left
                      </span>
                    )}
                  </td>
                  <td>{formatCount(item.unitsSoldLast30Days)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollArea>
      )}
    </Panel>
  )
}
