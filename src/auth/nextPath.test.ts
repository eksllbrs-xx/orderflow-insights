import { describe, expect, it } from 'vitest'
import { safeNextPath } from './nextPath'

describe('safeNextPath', () => {
  it.each(['/', '/?from=2026-12-01&to=2026-12-07', '/products'])('keeps the same-site path %s', (path) => {
    expect(safeNextPath(path)).toBe(path)
  })

  it.each([null, '', 'https://evil.example', '//evil.example/x', '/\\evil.example', 'javascript:alert(1)'])(
    'replaces %s with the home page',
    (path) => {
      expect(safeNextPath(path)).toBe('/')
    },
  )
})
