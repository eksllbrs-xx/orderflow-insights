import { describe, expect, it } from 'vitest'
import { formatDate, formatPeso } from './format'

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
