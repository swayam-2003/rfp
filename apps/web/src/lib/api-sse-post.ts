import { API_BASE_URL } from '@/lib/api-config'

export type SseProgressHandler = (data: Record<string, unknown>) => void

export async function postWorkspaceSse<TDone>(
  path: string,
  body: Record<string, unknown>,
  token: string | null,
  onProgress?: SseProgressHandler,
): Promise<TDone> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let message = 'Request failed'
    try {
      const err = (await res.json()) as { message?: string | string[] }
      if (Array.isArray(err.message)) message = err.message.join(', ')
      else if (err.message) message = err.message
    } catch {
      // ignore
    }
    throw new Error(message)
  }
  const reader = res.body?.getReader()
  if (!reader) throw new Error('No response stream')
  const decoder = new TextDecoder()
  let buffer = ''
  let result: TDone | null = null
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() ?? ''
    for (const part of parts) {
      let event = 'message'
      let data = ''
      for (const line of part.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim()
        if (line.startsWith('data:')) data = line.slice(5).trim()
      }
      if (!data) continue
      const parsed = JSON.parse(data) as Record<string, unknown>
      if (event === 'error') {
        throw new Error(String(parsed.message ?? 'Stream error'))
      }
      if (event === 'progress' && onProgress) onProgress(parsed)
      if (event === 'done') result = parsed as TDone
    }
  }
  if (!result) throw new Error('Stream ended without result')
  return result
}