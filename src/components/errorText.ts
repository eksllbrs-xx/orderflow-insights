import { ContractError } from '../api/client'

/** What a panel says when its report fails. A contract mismatch is a bug, not something the admin can fix (ADR-006). */
export function errorText(error: Error): string {
  if (error instanceof ContractError) return 'Unexpected response from the server. This report cannot be shown.'
  return `This report could not be loaded. ${error.message}`
}
