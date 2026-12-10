import { API_BASE_URL } from './api-config'
import { parseApiError, type ApiErrorPayload } from './api-error'

export type ApiError = ApiErrorPayload

export async function apiUpload<T>(
  path: string,
  form: FormData,
  token: string | null,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    })
  } catch {
    throw parseApiError(0, 'Network error', null)
  }
  if (!response.ok) {
    let payload: unknown = null
    try {
      payload = await response.json()
    } catch {
      // ignore
    }
    throw parseApiError(response.status, response.statusText, payload)
  }
  return (await response.json()) as T
}