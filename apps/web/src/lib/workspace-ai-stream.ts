import { API_BASE_URL } from '@/lib/api-config'

export async function streamWorkspaceAiText(
  prompt: string,
  token: string | null,
  onText: (chunk: string) => void,
  options?: {
    context?: Record<string, unknown>
    purpose?: string
  },
): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/workspace/ai/complete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      prompt,
      json: false,
      purpose: options?.purpose ?? (options?.context ? 'xpedioo-assistant' : undefined),
      context: options?.context,
    }),
  })
  if (!res.ok) {
    let message = 'AI request failed'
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
  if (!reader) {
    throw new Error('No response stream')
  }
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() ?? ''
    for (const part of parts) {
      const lines = part.split('\n')
      let event = 'message'
      let data = ''
      for (const line of lines) {
        if (line.startsWith('event:')) event = line.slice(6).trim()
        if (line.startsWith('data:')) data = line.slice(5).trim()
      }
      if (!data) continue
      try {
        const parsed = JSON.parse(data) as { t?: string; text?: string; message?: string }
        if (event === 'error') {
          throw new Error(parsed.message ?? 'AI error')
        }
        const chunk = parsed.t ?? parsed.text ?? ''
        if (chunk) {
          full += chunk
          onText(full)
        }
        if (event === 'done' && parsed.text) {
          full = parsed.text
          onText(full)
        }
      } catch {
        // ignore malformed SSE lines
      }
    }
  }
  return full
}