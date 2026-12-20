import { describe, expect, it } from 'vitest'
import { loadSession, saveSession, type Session } from './session'

const session: Session = {
  token: 'abc',
  expiresAt: Date.parse('2026-12-20T10:00:00Z'),
  user: { id: '0193f4b2-0000-7000-8000-000000000001', email: 'a@shop.test', fullName: 'Shop Admin', role: 'Admin' },
}

describe('session storage', () => {
  it('returns a saved session until it expires', () => {
    saveSession(session)

    expect(loadSession(Date.parse('2026-12-20T09:59:59Z'))).toEqual(session)
    expect(loadSession(Date.parse('2026-12-20T10:00:00Z'))).toBeNull()
    expect(sessionStorage.length).toBe(0) // an expired session is removed, not kept around
  })

  it('treats a corrupt or tampered value as signed out', () => {
    sessionStorage.setItem('orderflow-insights.session', '{not json')
    expect(loadSession()).toBeNull()

    sessionStorage.setItem('orderflow-insights.session', JSON.stringify({ ...session, user: { ...session.user, role: 'Owner' } }))
    expect(loadSession(0)).toBeNull()
  })
})
