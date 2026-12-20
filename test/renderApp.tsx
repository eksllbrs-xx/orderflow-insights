import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { AppProviders } from '../src/App'
import { newQueryClient, routes } from '../src/routes'

/** Renders the whole app (real routes, providers and query client) at `path`, against the MSW mock of OrderFlow. */
export function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const user = userEvent.setup()
  const view = render(
    <AppProviders queryClient={newQueryClient()}>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { ...view, router, user }
}
