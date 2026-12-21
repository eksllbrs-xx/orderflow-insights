/**
 * Change against the previous period, for the KPI cards (FR-9).
 * `null` when a percentage would mislead: no previous figure, or a previous figure of zero or below
 * (from ₱0 any sale is "+∞%", and a change from a negative net is not a percentage anyone can read).
 */
export function percentChange(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous <= 0) return null
  return (current - previous) / previous
}

export type Direction = 'up' | 'down' | 'flat'

export function directionOf(change: number | null): Direction | null {
  if (change === null) return null
  // Under 0.05% shows as 0.0%, so it is no change for the arrow either.
  if (Math.abs(change) < 0.0005) return 'flat'
  return change > 0 ? 'up' : 'down'
}

const percent = new Intl.NumberFormat('en-PH', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** `▲ 12.5%`, `▼ 3.0%`, `0.0%`, or `—` when there is nothing to compare with. */
export function formatChange(change: number | null): string {
  const direction = directionOf(change)
  if (change === null || direction === null) return '—'
  if (direction === 'flat') return percent.format(0)
  return `${direction === 'up' ? '▲' : '▼'} ${percent.format(Math.abs(change))}`
}
