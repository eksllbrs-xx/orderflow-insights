import { lazy, Suspense } from 'react'

// The dashboard (and its charts) loads after sign-in, so the sign-in page stays small.
const DashboardPage = lazy(() => import('./DashboardPage').then((m) => ({ default: m.DashboardPage })))

export function LazyDashboardPage() {
  return (
    <Suspense fallback={<p className="visually-hidden">Loading the dashboard…</p>}>
      <DashboardPage />
    </Suspense>
  )
}
