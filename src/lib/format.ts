/** Formatting for the Philippines: ₱1,234.50 and 20 Dec 2026. Pure functions, unit-tested. */

const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })

export function formatPeso(amount: number): string {
  return peso.format(amount)
}

// en-PH writes "Dec 20, 2026"; en-GB gives the day-first form FR-13 asks for, which reads the same to every reader.
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** A calendar date (`yyyy-MM-dd`, no time zone) as `20 Dec 2026`. */
export function formatDate(isoDate: string): string {
  return day.format(new Date(`${isoDate}T00:00:00Z`))
}

const count = new Intl.NumberFormat('en-PH')

export function formatCount(value: number): string {
  return count.format(value)
}

const share = new Intl.NumberFormat('en-PH', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** 0.1765 → 17.7% */
export function formatShare(value: number): string {
  return share.format(value)
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** `22 Nov – 21 Dec 2026`, or `1 – 7 Dec 2026` within a month; the year only once when it is the same. */
export function formatRange(from: string, to: string): string {
  if (from === to) return formatDate(from)
  const sameYear = from.slice(0, 4) === to.slice(0, 4)
  const sameMonth = sameYear && from.slice(5, 7) === to.slice(5, 7)
  const start = sameMonth ? String(Number(from.slice(8, 10))) : sameYear ? dayMonth.format(new Date(`${from}T00:00:00Z`)) : formatDate(from)
  return `${start} – ${formatDate(to)}`
}

/** `20 Dec` for chart axes, where the year is in the panel's subtitle. */
export function formatDayMonth(isoDate: string): string {
  return dayMonth.format(new Date(`${isoDate}T00:00:00Z`))
}
