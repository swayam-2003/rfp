export type ApiErrorPayload = {
  message: string
  status: number
  path?: string
  timestamp?: string
}

export function parseApiError(
  status: number,
  statusText: string,
  payload: unknown,
): ApiErrorPayload {
  let message = statusText || 'Request failed'
  let path: string | undefined
  let timestamp: string | undefined

  if (payload && typeof payload === 'object') {
    const body = payload as Record<string, unknown>
    const raw = body.message
    if (typeof raw === 'string') message = raw
    else if (Array.isArray(raw)) message = raw.join(', ')
    if (typeof body.path === 'string') path = body.path
    if (typeof body.timestamp === 'string') timestamp = body.timestamp
  }

  if (status === 0) {
    message =
      'Cannot reach the API. Start the API server (pnpm dev:api from repo root).'
  } else if (status === 401) {
    message = message || 'Session expired. Sign in again.'
  } else if (status === 403) {
    message = message || 'You do not have permission for this action.'
  } else if (status >= 500) {
    message = message || 'Server error. Try again or contact support.'
  }

  return { message, status, path, timestamp }
}

export function isApiErrorPayload(value: unknown): value is ApiErrorPayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    'status' in value &&
    typeof (value as ApiErrorPayload).message === 'string' &&
    typeof (value as ApiErrorPayload).status === 'number'
  )
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (isApiErrorPayload(error)) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}