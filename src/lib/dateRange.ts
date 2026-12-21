/**
 * Date ranges as the reports use them: inclusive calendar days (`yyyy-MM-dd`) in the shop's time zone.
 * Pure functions on date strings; "today" is passed in, so every rule here is unit-tested without a clock.
 */

export type DateRange = { from: string; to: string }

export const MAX_DAYS = 366 // OrderFlow refuses longer ranges
export const DEFAULT_PRESET = 'last-30'

export const PRESETS = [
  { id: 'last-7', label: 'Last 7 days' },
  { id: 'last-30', label: 'Last 30 days' },
  { id: 'last-90', label: 'Last 90 days' },
  { id: 'this-month', label: 'This month' },
  { id: 'last-month', label: 'Last month' },
] as const

export type PresetId = (typeof PRESETS)[number]['id']

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** True for a real calendar date in `yyyy-MM-dd` form (rejects 2026-02-30). */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** Today's date in `timeZone`, e.g. 2026-12-21 in Manila while it is still 20 Dec in UTC. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  // en-CA formats as yyyy-MM-dd.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Number of days in the range, both ends included. */
export function daysIn({ from, to }: DateRange): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1
}

export function rangeFromPreset(preset: PresetId, today: string): DateRange {
  const [year, month] = today.split('-').map(Number) as [number, number]
  const firstOfMonth = `${today.slice(0, 7)}-01`
  switch (preset) {
    case 'last-7':
      return { from: addDays(today, -6), to: today }
    case 'last-30':
      return { from: addDays(today, -29), to: today }
    case 'last-90':
      return { from: addDays(today, -89), to: today }
    case 'this-month':
      return { from: firstOfMonth, to: today }
    case 'last-month': {
      const first = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 10)
      return { from: first, to: addDays(firstOfMonth, -1) }
    }
  }
}

/** The preset that produces exactly this range today, if any (to mark it as selected). */
export function presetOf(range: DateRange, today: string): PresetId | undefined {
  return PRESETS.find((p) => {
    const r = rangeFromPreset(p.id, today)
    return r.from === range.from && r.to === range.to
  })?.id
}

/** Why a range is not acceptable, in words for the admin; null when it is fine. */
export function rangeError({ from, to }: DateRange): string | null {
  if (!isIsoDate(from) || !isIsoDate(to)) return 'Enter both dates.'
  if (from > to) return 'The start date must be on or before the end date.'
  if (daysIn({ from, to }) > MAX_DAYS) return `Choose at most ${MAX_DAYS} days.`
  return null
}

/**
 * Reads `?from&to` from the URL. Missing → the default range; present but unusable (a hand-edited or
 * truncated link) → the default range and `invalid: true`, so the page can say so instead of failing.
 */
export function rangeFromParams(params: URLSearchParams, today: string): { range: DateRange; invalid: boolean } {
  const from = params.get('from')
  const to = params.get('to')
  const fallback = rangeFromPreset(DEFAULT_PRESET, today)
  if (from === null && to === null) return { range: fallback, invalid: false }
  const range = { from: from ?? '', to: to ?? '' }
  return rangeError(range) ? { range: fallback, invalid: true } : { range, invalid: false }
}

