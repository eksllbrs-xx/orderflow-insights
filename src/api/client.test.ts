import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { problem, server } from '../../test/server'
import { ApiError, apiRequest, ContractError, UnauthorizedError } from './client'

const schema = z.object({ total: z.number() })

describe('apiRequest', () => {
  it('sends the token and returns the checked body', async () => {
    let auth: string | null = null
    server.use(
      http.get('*/api/test', ({ request }) => {
        auth = request.headers.get('Authorization')
        return HttpResponse.json({ total: 12.5, extra: 'ignored' })
      }),
    )

    await expect(apiRequest('/api/test', schema, { token: 't0k3n' })).resolves.toEqual({ total: 12.5 })
    expect(auth).toBe('Bearer t0k3n')
  })

  it('turns a problem body into an ApiError with its title and detail', async () => {
    server.use(http.get('*/api/test', () => problem(400, 'One or more validation errors occurred.', "'from' must be on or before 'to'.")))

    const error = await apiRequest('/api/test', schema).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, title: 'One or more validation errors occurred.', detail: "'from' must be on or before 'to'." })
  })

  it('reports a 401 on an authorised request as UnauthorizedError, and reads Retry-After on a 429', async () => {
    server.use(
      http.get('*/api/test', () => problem(401, 'Unauthorized')),
      http.post('*/api/slow', () => problem(429, 'Too many requests', undefined, { 'Retry-After': '42' })),
    )

    await expect(apiRequest('/api/test', schema, { token: 'old' })).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(apiRequest('/api/slow', schema, { method: 'POST', body: {} })).rejects.toMatchObject({ status: 429, retryAfterSeconds: 42 })
  })

  it('fails loudly when the response has the wrong shape, instead of passing it on', async () => {
    server.use(http.get('*/api/test', () => HttpResponse.json({ total: '12.50' })))

    const error = await apiRequest('/api/test', schema).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ContractError)
    expect((error as Error).message).toContain('total')
  })

  it('keeps the status text when an error has no JSON body, e.g. from a proxy', async () => {
    server.use(http.get('*/api/test', () => new HttpResponse('<html>Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' })))

    await expect(apiRequest('/api/test', schema)).rejects.toMatchObject({ status: 502, title: 'Bad Gateway' })
  })
})
