import { QueryClient } from '@tanstack/react-query'
import { Navigate, type RouteObject } from 'react-router'
import { UnauthorizedError } from './api/client'
import { RequireAdmin } from './auth/RequireAdmin'
import { SignInPage } from './auth/SignInPage'
import { LazyDashboardPage } from './dashboard/LazyDashboardPage'

export const routes: RouteObject[] = [
  { path: '/sign-in', element: <SignInPage /> },
  {
    path: '/',
    element: (
      <RequireAdmin>
        <LazyDashboardPage />
      </RequireAdmin>
    ),
  },
  { path: '*', element: <Navigate to="/" replace /> },
]

export function newQueryClient({ retryDelay }: { retryDelay?: number } = {}) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Tests pass 0 to keep the retry rules without waiting for them.
        ...(retryDelay === undefined ? {} : { retryDelay }),
        staleTime: 60_000,
        // Retry network blips, but not answers the server meant (4xx) or a broken contract.
        retry: (failures, error) => failures < 2 && !(error instanceof UnauthorizedError) && !('status' in error && Number(error.status) < 500),
      },
    },
  })
}
