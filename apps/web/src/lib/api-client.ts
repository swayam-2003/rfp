import { API_BASE_URL } from './api-config'
import { parseApiError, type ApiErrorPayload } from './api-error'

export type ApiError = ApiErrorPayload

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
  token?: string | null
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, token, headers, ...rest } = options
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    const err = parseApiError(0, 'Network error', null)
    throw Object.assign(new Error(err.message), err)
  }

  if (!response.ok) {
    let payload: unknown = null
    try {
      payload = await response.json()
    } catch {
      // ignore parse errors
    }
    const err = parseApiError(response.status, response.statusText, payload)
    throw Object.assign(new Error(err.message), err)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}