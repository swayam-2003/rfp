export type AssistantMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

export type AssistantThread = {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messages: AssistantMessage[]
}

const THREADS_KEY = 'rfp-studio:assistant:threads'
const ACTIVE_KEY = 'rfp-studio:assistant:active-thread'
const FAB_VISIBLE_KEY = 'rfp-studio:assistant:fab-visible'

function readThreads(): AssistantThread[] {
  try {
    const raw = localStorage.getItem(THREADS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AssistantThread[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeThreads(threads: AssistantThread[]) {
  localStorage.setItem(THREADS_KEY, JSON.stringify(threads))
}

export function getFabVisible(): boolean {
  const raw = localStorage.getItem(FAB_VISIBLE_KEY)
  if (raw === null) return true
  return raw === 'true'
}

export function setFabVisible(visible: boolean) {
  localStorage.setItem(FAB_VISIBLE_KEY, String(visible))
}

export function getActiveThreadId(): string | null {
  return localStorage.getItem(ACTIVE_KEY)
}

export function setActiveThreadId(id: string | null) {
  if (id) localStorage.setItem(ACTIVE_KEY, id)
  else localStorage.removeItem(ACTIVE_KEY)
}

export function listThreads(): AssistantThread[] {
  return readThreads().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )
}

export function getThread(id: string): AssistantThread | undefined {
  return readThreads().find((t) => t.id === id)
}

export function createThread(title = 'New chat'): AssistantThread {
  const now = new Date().toISOString()
  const thread: AssistantThread = {
    id: crypto.randomUUID(),
    title,
    createdAt: now,
    updatedAt: now,
    messages: [],
  }
  const next = [thread, ...readThreads()]
  writeThreads(next)
  setActiveThreadId(thread.id)
  return thread
}

export function upsertThread(thread: AssistantThread) {
  const threads = readThreads()
  const idx = threads.findIndex((t) => t.id === thread.id)
  if (idx >= 0) threads[idx] = thread
  else threads.unshift(thread)
  writeThreads(threads)
}

export function deleteThread(id: string) {
  const threads = readThreads().filter((t) => t.id !== id)
  writeThreads(threads)
  if (getActiveThreadId() === id) {
    setActiveThreadId(threads[0]?.id ?? null)
  }
}

export function updateMessageContent(threadId: string, messageId: string, content: string) {
  const threads = readThreads()
  const idx = threads.findIndex((t) => t.id === threadId)
  if (idx < 0) return
  const thread = threads[idx]!
  const message = thread.messages.find((m) => m.id === messageId)
  if (!message) return
  message.content = content
  thread.updatedAt = new Date().toISOString()
  threads[idx] = thread
  writeThreads(threads)
}

export function appendMessage(threadId: string, message: AssistantMessage) {
  const threads = readThreads()
  const idx = threads.findIndex((t) => t.id === threadId)
  if (idx < 0) return
  const thread = threads[idx]!
  thread.messages.push(message)
  thread.updatedAt = message.createdAt
  if (message.role === 'user' && thread.title === 'New chat') {
    thread.title =
      message.content.trim().slice(0, 48) +
      (message.content.length > 48 ? '…' : '')
  }
  threads[idx] = thread
  writeThreads(threads)
}