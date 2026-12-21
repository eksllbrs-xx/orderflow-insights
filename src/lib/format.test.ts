import { describe, expect, it } from 'vitest'
import { formatCount, formatDate, formatPeso, formatRange, formatShare } from './format'

describe('formatPeso', () => {
  it.each([
    [1234.5, '₱1,234.50'],
    [0, '₱0.00'],
    [-149, '-₱149.00'],
    [1000000, '₱1,000,000.00'],
  ])('%s → %s', (amount, expected) => {
    expect(formatPeso(amount)).toBe(expected)
  })
})

describe('formatDate', () => {
  it('shows a calendar date the same way in any browser time zone', () => {
    // Parsed as UTC and formatted in UTC, so a browser in New York still shows 20 Dec, not 19 Dec.
    expect(formatDate('2026-12-20')).toBe('20 Dec 2026')
    expect(formatDate('2027-01-01')).toBe('1 Jan 2027')
  })
})

describe('formatRange', () => {
  it.each([
    ['2026-11-22', '2026-12-21', '22 Nov – 21 Dec 2026'],
    ['2026-12-01', '2026-12-07', '1 – 7 Dec 2026'],
    ['2025-12-22', '2026-01-04', '22 Dec 2025 – 4 Jan 2026'],
    ['2026-12-21', '2026-12-21', '21 Dec 2026'],
  ])('%s to %s → %s', (from, to, text) => {
    expect(formatRange(from, to)).toBe(text)
  })
})

describe('counts and shares', () => {
  it('groups thousands and shows shares to one decimal', () => {
    expect(formatCount(1363)).toBe('1,363')
    expect(formatShare(0.1765)).toBe('17.7%')
    expect(formatShare(1)).toBe('100.0%')
  })
})
