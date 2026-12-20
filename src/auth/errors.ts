import { ApiError } from '../api/client'

/** Signing in as a customer is refused here, even though the credentials are valid. */
export class NotAnAdminError extends Error {
  constructor() {
    super('This dashboard is for shop admins. Sign in with an admin account.')
    this.name = 'NotAnAdminError'
  }
}
/** A message for a failed sign-in, worded for the person at the keyboard. */
export function signInErrorMessage(error: unknown): string {
  if (error instanceof NotAnAdminError) return error.message
  if (error instanceof ApiError) {
    if (error.status === 401) return 'The email or password is wrong.'
    if (error.status === 429) {
      const wait = error.retryAfterSeconds ? ` Try again in ${error.retryAfterSeconds} seconds.` : ' Try again in a minute.'
      return `Too many sign-in attempts.${wait}`
    }
    if (error.status === 400) return 'Enter a valid email address and a password.'
  }
  return 'Could not reach OrderFlow. Check that the API is running, then try again.'
}
