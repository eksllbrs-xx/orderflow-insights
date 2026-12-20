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
