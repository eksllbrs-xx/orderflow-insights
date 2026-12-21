import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { AppProviders } from '../src/App'
import { saveSession } from '../src/auth/session'
import { newQueryClient, routes } from '../src/routes'
import { ADMIN } from './server'

/** Renders the whole app (real routes, providers and query client) at `path`, against the MSW mock of OrderFlow. */
export function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const user = userEvent.setup()
  const view = render(
    <AppProviders queryClient={newQueryClient({ retryDelay: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { ...view, router, user }
}

/** Starts the app already signed in as the test admin, the way a reload with a saved session does. */
export function renderSignedIn(path: string) {
  saveSession({
    token: ADMIN.token,
    expiresAt: Date.now() + 3_600_000,
    user: { id: '0193f4b2-0000-7000-8000-000000000001', email: ADMIN.email, fullName: 'Shop Admin', role: 'Admin' },
  })
  return renderApp(path)
}
