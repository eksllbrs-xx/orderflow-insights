import type { z } from 'zod'

/** The API answered with an error status. `title` and `detail` come from its RFC 9457 problem body. */
export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail?: string
  readonly retryAfterSeconds?: number

  constructor(status: number, title: string, detail?: string, retryAfterSeconds?: number) {
    super(detail ? `${title}: ${detail}` : title)
    this.name = 'ApiError'
    this.status = status
    this.title = title
    this.detail = detail
    this.retryAfterSeconds = retryAfterSeconds
  }
}

/** The response did not have the expected shape: the API and the dashboard disagree (ADR-006). */
export class ContractError extends Error {
  readonly path: string

  constructor(path: string, issues: string) {
    super(`Unexpected response from ${path}: ${issues}`)
    this.name = 'ContractError'
    this.path = path
  }
}

/** The request was sent without a valid token, or the token has expired. */
export class UnauthorizedError extends ApiError {
  constructor(detail?: string) {
    super(401, 'Signed out', detail)
    this.name = 'UnauthorizedError'
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST'
  body?: unknown
  token?: string
  signal?: AbortSignal
}

/**
 * Calls the OrderFlow API on this origin (nginx or Vite forwards `/api`, ADR-004) and checks the
 * response against `schema`, so the rest of the app only ever sees data of the expected shape.
 */
export async function apiRequest<S extends z.ZodType>(
  path: `/api/${string}`,
  schema: S,
  { method = 'GET', body, token, signal }: RequestOptions = {},
): Promise<z.infer<S>> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  // An absolute URL on this origin: browsers accept a bare path, but the test runner's fetch does not.
  const response = await fetch(new URL(path, window.location.origin), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (!response.ok) {
    throw await toError(response, Boolean(token))
  }

  const json: unknown = await response.json()
  const parsed = schema.safeParse(json)
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ')
    throw new ContractError(path, issues)
  }
  return parsed.data
}

async function toError(response: Response, hadToken: boolean): Promise<ApiError> {
  let title = response.statusText || `HTTP ${response.status}`
  let detail: string | undefined
  try {
    const problem = (await response.json()) as { title?: unknown; detail?: unknown; errors?: unknown }
    if (typeof problem.title === 'string') title = problem.title
    if (typeof problem.detail === 'string') detail = problem.detail
    // Validation problems (400) list their messages per field instead of a detail.
    else if (problem.errors && typeof problem.errors === 'object') {
      const messages = Object.values(problem.errors).flat().filter((m): m is string => typeof m === 'string')
      if (messages.length > 0) detail = messages.join(' ')
    }
  } catch {
    // Not a JSON body (e.g. a proxy error page): keep the status text.
  }

  if (response.status === 401 && hadToken) {
    return new UnauthorizedError(detail)
  }

  const retryAfter = Number(response.headers.get('Retry-After'))
  return new ApiError(response.status, title, detail, Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined)
}
