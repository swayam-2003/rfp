import type { QueryClient } from '@tanstack/react-query'
import { workspaceDocumentEventsUrl } from '@/lib/workspace/document-store-api'

let queryClient: QueryClient | null = null
let eventSource: EventSource | null = null
let activeToken: string | null = null
let subscriberCount = 0
let flushTimer: ReturnType<typeof setTimeout> | undefined
const dirtyPaths = new Set<string>()

function closeEventSource() {
  eventSource?.close()
  eventSource = null
  activeToken = null
}

function flushInvalidations() {
  flushTimer = undefined
  const client = queryClient
  if (!client) return
  for (const path of dirtyPaths) {
    void client.invalidateQueries({ queryKey: ['workspace', path] })
  }
  dirtyPaths.clear()
}

function scheduleInvalidation(collectionPath: string) {
  dirtyPaths.add(collectionPath)
  clearTimeout(flushTimer)
  flushTimer = setTimeout(flushInvalidations, 120)
}

function parseChangePath(data: string): string | null {
  try {
    const parsed = JSON.parse(data) as { path?: string }
    return typeof parsed.path === 'string' ? parsed.path : null
  } catch {
    return null
  }
}

function ensureEventSource(token: string) {
  if (eventSource && activeToken === token) return
  closeEventSource()
  const url = workspaceDocumentEventsUrl(token)
  if (!url) return
  activeToken = token
  eventSource = new EventSource(url)
  eventSource.onmessage = (event) => {
    const path = parseChangePath(String(event.data))
    if (path) scheduleInvalidation(path)
  }
}

/** One shared SSE connection per logged-in session (reference-counted). */
export function acquireWorkspaceLiveSync(
  client: QueryClient,
  token: string | null,
): void {
  queryClient = client
  if (!token) return
  subscriberCount += 1
  ensureEventSource(token)
}

export function releaseWorkspaceLiveSync(): void {
  subscriberCount = Math.max(0, subscriberCount - 1)
  if (subscriberCount === 0) {
    clearTimeout(flushTimer)
    flushTimer = undefined
    dirtyPaths.clear()
    closeEventSource()
  }
}