import { describe, expect, it } from 'vitest'
import { formatChange, percentChange } from './change'

describe('change against the previous period', () => {
  it.each([
    [438933, 367739, '▲ 19.4%'],
    [100, 125, '▼ 20.0%'],
    [100, 100, '0.0%'],
    [100.04, 100, '0.0%'], // too small to show: no arrow either
  ])('%d vs %d → %s', (current, previous, text) => {
    expect(formatChange(percentChange(current, previous))).toBe(text)
  })

  it('shows — instead of a percentage when the previous period was zero, negative or missing', () => {
    expect(formatChange(percentChange(500, 0))).toBe('—')
    expect(formatChange(percentChange(500, -200))).toBe('—') // net sales below zero: refunds exceeded sales
    expect(formatChange(percentChange(null, 1250))).toBe('—') // no average order value without orders
    expect(formatChange(percentChange(1250, null))).toBe('—')
  })
})
