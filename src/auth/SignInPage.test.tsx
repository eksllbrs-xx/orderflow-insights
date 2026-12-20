import { screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'
import { ADMIN, CUSTOMER, problem, server } from '../../test/server'
import { saveSession } from './session'

async function signIn(user: UserEvent, email: string, password: string) {
  await user.type(screen.getByLabelText('Email'), email)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('sign-in', () => {
  it('sends a signed-out visitor to sign-in, then back to the page they asked for', async () => {
    const { router, user } = renderApp('/?from=2026-12-01&to=2026-12-07')

    expect(await screen.findByRole('heading', { name: 'OrderFlow Insights' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent('/?from=2026-12-01&to=2026-12-07')}`)

    await signIn(user, ADMIN.email, ADMIN.password)

    expect(await screen.findByText(/Net sales from 21 Nov 2026 to 20 Dec 2026 \(Asia\/Manila\)/)).toBeInTheDocument()
    expect(screen.getByText('₱122,500.50')).toBeInTheDocument()
    expect(screen.getByText('Shop Admin')).toBeInTheDocument()
    expect(router.state.location.pathname + router.state.location.search).toBe('/?from=2026-12-01&to=2026-12-07')
  })

  it('refuses a customer account and keeps no session', async () => {
    const { user } = renderApp('/sign-in')

    await signIn(user, CUSTOMER.email, CUSTOMER.password)

    expect(await screen.findByRole('alert')).toHaveTextContent('This dashboard is for shop admins. Sign in with an admin account.')
    expect(sessionStorage.length).toBe(0)
  })

  it('says so when the password is wrong', async () => {
    const { user } = renderApp('/sign-in')

    await signIn(user, ADMIN.email, 'not-the-password')

    expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is wrong.')
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  })

  it("passes on OrderFlow's rate limit with the wait time", async () => {
    server.use(http.post('*/api/auth/login', () => problem(429, 'Too many requests', undefined, { 'Retry-After': '30' })))
    const { user } = renderApp('/sign-in')

    await signIn(user, ADMIN.email, ADMIN.password)

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many sign-in attempts. Try again in 30 seconds.')
  })

  it('does not follow a next link to another site', async () => {
    const { router, user } = renderApp(`/sign-in?next=${encodeURIComponent('//evil.example/phish')}`)

    await signIn(user, ADMIN.email, ADMIN.password)

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })
})

describe('session', () => {
  it('survives a reload, and signing out clears it', async () => {
    const first = renderApp('/sign-in')
    await signIn(first.user, ADMIN.email, ADMIN.password)
    await screen.findByText('₱122,500.50')
    first.unmount()

    const second = renderApp('/')
    expect(await screen.findByText('₱122,500.50')).toBeInTheDocument()

    await second.user.click(screen.getByRole('button', { name: 'Sign out' }))

    await waitFor(() => expect(second.router.state.location.pathname).toBe('/sign-in'))
    expect(sessionStorage.length).toBe(0)
    expect(screen.queryByRole('status')).not.toBeInTheDocument() // a chosen sign-out is not an "expired" notice
  })

  it('returns to sign-in with a notice when OrderFlow rejects the token, then back to the same page', async () => {
    // A session saved earlier whose token OrderFlow no longer accepts (revoked, or the API's signing key changed).
    saveSession({
      token: 'revoked-token',
      expiresAt: Date.now() + 3_600_000,
      user: { id: '0193f4b2-0000-7000-8000-000000000001', email: ADMIN.email, fullName: 'Shop Admin', role: 'Admin' },
    })
    const { router, user } = renderApp('/?from=2026-12-02')

    expect(await screen.findByRole('status')).toHaveTextContent('Your session ended. Sign in again to continue where you were.')
    expect(router.state.location.search).toBe(`?next=${encodeURIComponent('/?from=2026-12-02')}`)
    expect(sessionStorage.length).toBe(0)

    await signIn(user, ADMIN.email, ADMIN.password)

    expect(await screen.findByText('₱122,500.50')).toBeInTheDocument()
    expect(router.state.location.pathname + router.state.location.search).toBe('/?from=2026-12-02')
  })
})
