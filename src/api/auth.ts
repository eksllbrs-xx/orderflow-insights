import { z } from 'zod'
import { apiRequest } from './client'

export const tokenSchema = z.object({
  accessToken: z.string().min(1),
  expiresUtc: z.iso.datetime({ offset: true, local: true }),
})

export const userSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  fullName: z.string(),
  role: z.enum(['Customer', 'Admin']),
})

export type User = z.infer<typeof userSchema>

export function login(email: string, password: string) {
  return apiRequest('/api/auth/login', tokenSchema, { method: 'POST', body: { email, password } })
}

export function me(token: string) {
  return apiRequest('/api/auth/me', userSchema, { token })
}
