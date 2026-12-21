import { describe, expect, it } from 'vitest'
import { daysIn, isIsoDate, presetOf, rangeError, rangeFromParams, rangeFromPreset, todayIn } from './dateRange'

describe('todayIn', () => {
  it("uses the shop's calendar day, not UTC's", () => {
    // 17:30 UTC on 20 Dec is 01:30 on 21 Dec in Manila (UTC+8, no daylight saving).
    const now = new Date('2026-12-20T17:30:00Z')
    expect(todayIn('Asia/Manila', now)).toBe('2026-12-21')
    expect(todayIn('UTC', now)).toBe('2026-12-20')
    expect(todayIn('America/New_York', now)).toBe('2026-12-20')
  })
})

describe('rangeFromPreset', () => {
  const today = '2026-12-21'

  it.each([
    ['last-7', '2026-12-15', '2026-12-21', 7],
    ['last-30', '2026-11-22', '2026-12-21', 30],
    ['last-90', '2026-09-23', '2026-12-21', 90],
    ['this-month', '2026-12-01', '2026-12-21', 21],
    ['last-month', '2026-11-01', '2026-11-30', 30],
  ] as const)('%s → %s to %s (%i days, both ends included)', (preset, from, to, days) => {
    const range = rangeFromPreset(preset, today)
    expect(range).toEqual({ from, to })
    expect(daysIn(range)).toBe(days)
  })

  it('handles month and year edges', () => {
    expect(rangeFromPreset('last-month', '2027-01-05')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(rangeFromPreset('last-month', '2028-03-31')).toEqual({ from: '2028-02-01', to: '2028-02-29' }) // leap year
    expect(rangeFromPreset('last-7', '2027-01-03')).toEqual({ from: '2026-12-28', to: '2027-01-03' })
  })

  it('recognises a preset from its range, and only on the day it applies', () => {
    expect(presetOf({ from: '2026-12-15', to: '2026-12-21' }, today)).toBe('last-7')
    expect(presetOf({ from: '2026-12-15', to: '2026-12-21' }, '2026-12-22')).toBeUndefined()
    expect(presetOf({ from: '2026-12-02', to: '2026-12-09' }, today)).toBeUndefined()
  })
})

describe('validation', () => {
  it('accepts only real calendar dates', () => {
    expect(isIsoDate('2026-02-28')).toBe(true)
    expect(isIsoDate('2026-02-30')).toBe(false)
    expect(isIsoDate('2026-2-3')).toBe(false)
    expect(isIsoDate('20 Dec 2026')).toBe(false)
  })

  it.each([
    [{ from: '2026-12-01', to: '2026-12-01' }, null],
    [{ from: '2025-12-21', to: '2026-12-21' }, null], // 366 days: the maximum
    [{ from: '2025-12-20', to: '2026-12-21' }, 'Choose at most 366 days.'],
    [{ from: '2026-12-10', to: '2026-12-01' }, 'The start date must be on or before the end date.'],
    [{ from: '', to: '2026-12-01' }, 'Enter both dates.'],
  ])('%o → %s', (range, error) => {
    expect(rangeError(range)).toBe(error)
  })

  it('reads the range from the URL, falling back to the last 30 days for a missing or broken one', () => {
    const today = '2026-12-21'
    const last30 = { from: '2026-11-22', to: '2026-12-21' }
    expect(rangeFromParams(new URLSearchParams('from=2026-12-01&to=2026-12-07'), today)).toEqual({ range: { from: '2026-12-01', to: '2026-12-07' }, invalid: false })
    expect(rangeFromParams(new URLSearchParams(''), today)).toEqual({ range: last30, invalid: false })
    expect(rangeFromParams(new URLSearchParams('from=2026-12-01'), today)).toEqual({ range: last30, invalid: true })
    expect(rangeFromParams(new URLSearchParams('from=yesterday&to=today'), today)).toEqual({ range: last30, invalid: true })
  })
})
