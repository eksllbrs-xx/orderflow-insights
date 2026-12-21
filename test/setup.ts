import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { requests, server } from './server'

// jsdom has no layout, so it has no ResizeObserver; Recharts' ResponsiveContainer needs one. The stub reports
// a fixed size, enough for the chart to render its SVG in tests.
class ResizeObserverStub {
  private readonly callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }
  observe(target: Element) {
    this.callback([{ target, contentRect: { width: 800, height: 288 } } as unknown as ResizeObserverEntry], this as unknown as ResizeObserver)
  }
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver

// Every request must be answered by a handler: an unexpected call fails the test instead of hanging.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  requests.length = 0
  sessionStorage.clear()
})
afterAll(() => server.close())
