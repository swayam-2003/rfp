import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  appendMessage,
  createThread,
  deleteThread as deleteStoredThread,
  getActiveThreadId,
  getFabVisible,
  getThread,
  listThreads,
  setActiveThreadId,
  setFabVisible,
  type AssistantMessage,
  type AssistantThread,
} from '@/lib/assistant-storage'

type AssistantContextValue = {
  fabVisible: boolean
  setFabVisibleState: (visible: boolean) => void
  panelOpen: boolean
  setPanelOpen: (open: boolean) => void
  historyOpen: boolean
  setHistoryOpen: (open: boolean) => void
  expanded: boolean
  setExpanded: (expanded: boolean) => void
  threads: AssistantThread[]
  activeThread: AssistantThread | null
  refreshThreads: () => void
  startNewThread: () => void
  selectThread: (id: string) => void
  removeThread: (id: string) => void
  sendMessage: (content: string) => void
  thinking: boolean
  openAssistant: () => void
  showFabAndOpen: () => void
}

const AssistantContext = createContext<AssistantContextValue | null>(null)

function ensureActiveThread(): AssistantThread {
  const existing = getActiveThreadId()
  if (existing) {
    const thread = getThread(existing)
    if (thread) return thread
  }
  return createThread()
}

export function AssistantProvider({ children }: { children: ReactNode }) {
  const [fabVisible, setFabVisibleLocal] = useState(getFabVisible)
  const [panelOpen, setPanelOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [threads, setThreads] = useState(listThreads)
  const [activeThread, setActiveThread] = useState<AssistantThread | null>(() => {
    const id = getActiveThreadId()
    if (id) return getThread(id) ?? null
    return null
  })
  const [thinking, setThinking] = useState(false)

  const refreshThreads = useCallback(() => {
    setThreads(listThreads())
    const id = getActiveThreadId()
    setActiveThread(id ? getThread(id) ?? null : null)
  }, [])

  const setFabVisibleState = useCallback(
    (visible: boolean) => {
      setFabVisible(visible)
      setFabVisibleLocal(visible)
      if (!visible) setPanelOpen(false)
      if (visible && !getActiveThreadId()) {
        const t = createThread()
        setActiveThread(t)
        refreshThreads()
      }
    },
    [refreshThreads],
  )

  const startNewThread = useCallback(() => {
    const t = createThread()
    setActiveThread(t)
    refreshThreads()
  }, [refreshThreads])

  const selectThread = useCallback(
    (id: string) => {
      setActiveThreadId(id)
      setActiveThread(getThread(id) ?? null)
    },
    [],
  )

  const removeThread = useCallback(
    (id: string) => {
      deleteStoredThread(id)
      refreshThreads()
    },
    [refreshThreads],
  )

  const openAssistant = useCallback(() => {
    if (!activeThread) {
      const t = ensureActiveThread()
      setActiveThread(t)
      refreshThreads()
    }
    setPanelOpen(true)
  }, [activeThread, refreshThreads])

  const showFabAndOpen = useCallback(() => {
    setFabVisibleState(true)
    openAssistant()
  }, [openAssistant, setFabVisibleState])

  const sendMessage = useCallback(
    (content: string) => {
      const text = content.trim()
      if (!text) return
      let thread = activeThread ?? ensureActiveThread()
      if (!activeThread) {
        setActiveThread(thread)
        refreshThreads()
      }

      const userMsg: AssistantMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      }
      appendMessage(thread.id, userMsg)
      thread = getThread(thread.id) ?? thread
      setActiveThread(thread)
      refreshThreads()

      setThinking(true)
      window.setTimeout(() => {
        const reply: AssistantMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: mockAssistantReply(text),
          createdAt: new Date().toISOString(),
        }
        appendMessage(thread.id, reply)
        setActiveThread(getThread(thread.id) ?? null)
        refreshThreads()
        setThinking(false)
      }, 650)
    },
    [activeThread, refreshThreads],
  )

  const value = useMemo(
    (): AssistantContextValue => ({
      fabVisible,
      setFabVisibleState,
      panelOpen,
      setPanelOpen,
      historyOpen,
      setHistoryOpen,
      expanded,
      setExpanded,
      threads,
      activeThread,
      refreshThreads,
      startNewThread,
      selectThread,
      removeThread,
      sendMessage,
      thinking,
      openAssistant,
      showFabAndOpen,
    }),
    [
      fabVisible,
      setFabVisibleState,
      panelOpen,
      historyOpen,
      expanded,
      threads,
      activeThread,
      refreshThreads,
      startNewThread,
      selectThread,
      removeThread,
      sendMessage,
      thinking,
      openAssistant,
      showFabAndOpen,
    ],
  )

  return (
    <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>
  )
}

export function useAssistant() {
  const ctx = useContext(AssistantContext)
  if (!ctx) throw new Error('useAssistant requires AssistantProvider')
  return ctx
}

function mockAssistantReply(userText: string): string {
  const lower = userText.toLowerCase()
  if (lower.includes('category') || lower.includes('rfp')) {
    return 'For RFP intake, use Upload RFP — the form can extract client, due date, and category when your AI key is configured under Settings → AI. Backend agent routing is coming soon.'
  }
  if (lower.includes('document')) {
    return 'Documents live under Documents in the sidebar. You can preview PDFs and images, rename, replace, or delete files. Live retrieval will connect once the API agent is wired.'
  }
  return `I received: "${userText.slice(0, 120)}${userText.length > 120 ? '…' : ''}"\n\nThis is the RFP Studio assistant shell (frontend preview). Connect your model in Settings → AI; server-side helpdesk streaming will plug in here like service-buddha Live Chat.`
}