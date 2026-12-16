import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { useAuth } from '@/context/auth-context'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import type { WorkspaceRequirement, WorkspaceRfp } from '@/lib/workspace/rfp-types'
import { buildXpediOoAssistantContext } from '@/lib/xpedioo-assistant-context'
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
  updateMessageContent,
  type AssistantMessage,
  type AssistantThread,
} from '@/lib/assistant-storage'
import { streamWorkspaceAiText } from '@/lib/workspace-ai-stream'
import { XPEDIOO_STEP_HELP } from '@/lib/xpedioo-step-help'
import { allGlossaryTerms } from '@/content/help/glossary'
import type { HelpArticle } from '@/content/help'
import {
  buildHelpGroundedUserPrompt,
  helpArticleForScreenKey,
  helpArticleFromLocation,
  resolveHelpArticleForExplain,
} from '@/lib/xpedioo-help-context'
import {
  isExplainIntent,
  summarizeHelpArticleForExplain,
  tryReasoningReply,
  wrapUserQuestionForAssistant,
} from '@/lib/xpedioo-offline-reply'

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
  askXpediOo: (aiPrompt: string, displayInChat?: string) => void
  askXpediOoAboutHelpArticle: (article: HelpArticle) => void
  thinking: boolean
  openAssistant: () => void
  showFabAndOpen: () => void
  selectedRequirementId: string | undefined
  setSelectedRequirementId: (id: string | undefined) => void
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
  const { getAccessToken, user } = useAuth()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const helpDocId = pathname.startsWith('/help') ? searchParams.get('doc') : null
  const { data: rfps = [] } = useLiveDocumentCollection<WorkspaceRfp>('rfps')
  const workspaceRfpId = pathname.match(/\/rfps\/([^/]+)/)?.[1]
  const workspaceRfp = workspaceRfpId
    ? rfps.find((row) => row.id === workspaceRfpId)
    : undefined
  const reqPath = workspaceRfpId ? `rfps/${workspaceRfpId}/reqs` : ''
  const { data: requirements = [] } =
    useLiveDocumentCollection<WorkspaceRequirement>(reqPath)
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
  const [selectedRequirementId, setSelectedRequirementId] = useState<string>()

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

  const selectThread = useCallback((id: string) => {
    setActiveThreadId(id)
    setActiveThread(getThread(id) ?? null)
  }, [])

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

  const runAssistantTurn = useCallback(
    async (display: string, aiPrompt: string) => {
      const text = display.trim()
      const prompt = aiPrompt.trim()
      if (!text || !prompt) return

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

      const assistantId = crypto.randomUUID()
      appendMessage(thread.id, {
        id: assistantId,
        role: 'assistant',
        content: '…',
        createdAt: new Date().toISOString(),
      })
      setActiveThread(getThread(thread.id) ?? null)
      refreshThreads()
      setThinking(true)

      const token = getAccessToken()
      const context = buildXpediOoAssistantContext({
        pathname,
        helpDocId,
        userName: user?.name,
        rfp: workspaceRfp ?? null,
        requirements,
        selectedRequirementId,
      })
      try {
        if (token) {
          await streamWorkspaceAiText(prompt, token, (partial) => {
            updateMessageContent(thread.id, assistantId, partial || '…')
            setActiveThread(getThread(thread.id) ?? null)
            refreshThreads()
          }, {
            purpose: 'xpedioo-assistant',
            context,
          })
        } else {
          throw new Error('not signed in')
        }
      } catch (error) {
        const fallback = offlineAssistantReply(
          text,
          pathname,
          helpDocId,
          error,
          workspaceRfp ?? null,
        )
        updateMessageContent(thread.id, assistantId, fallback)
        setActiveThread(getThread(thread.id) ?? null)
        refreshThreads()
      } finally {
        setThinking(false)
      }
    },
    [
      activeThread,
      getAccessToken,
      helpDocId,
      pathname,
      refreshThreads,
      requirements,
      user?.name,
      workspaceRfp,
      selectedRequirementId,
    ],
  )

  const sendMessage = useCallback(
    (content: string) => {
      const helpArticle = helpArticleFromLocation(pathname, helpDocId)
      const aiPrompt = wrapUserQuestionForAssistant(content, {
        pathname,
        helpDocId,
        helpArticle,
      })
      void runAssistantTurn(content, aiPrompt)
    },
    [helpDocId, pathname, runAssistantTurn],
  )

  const askXpediOo = useCallback(
    (aiPrompt: string, displayInChat?: string) => {
      showFabAndOpen()
      void runAssistantTurn(displayInChat ?? aiPrompt, aiPrompt)
    },
    [runAssistantTurn, showFabAndOpen],
  )

  const askXpediOoAboutHelpArticle = useCallback(
    (article: HelpArticle) => {
      const prompt = buildHelpGroundedUserPrompt(
        article,
        'Explain this help topic in plain words for someone using RFP Studio. Say what to do first and what matters most.',
      )
      askXpediOo(prompt, `Explain: ${article.title}`)
    },
    [askXpediOo],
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
      askXpediOo,
      askXpediOoAboutHelpArticle,
      thinking,
      openAssistant,
      showFabAndOpen,
      selectedRequirementId,
      setSelectedRequirementId,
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
      askXpediOo,
      askXpediOoAboutHelpArticle,
      thinking,
      openAssistant,
      showFabAndOpen,
      selectedRequirementId,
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

function offlineAssistantReply(
  prompt: string,
  pathname: string,
  helpDocId: string | null,
  error: unknown,
  rfp?: WorkspaceRfp | null,
): string {
  const reasoned = tryReasoningReply({
    prompt,
    pathname,
    helpDocId,
    rfp,
  })
  if (reasoned) return reasoned.replace(/\*\*/g, '')

  const explainArticle = resolveHelpArticleForExplain(prompt, pathname, helpDocId)
  if (explainArticle && isExplainIntent(prompt)) {
    return summarizeHelpArticleForExplain(explainArticle)
  }
  const lower = prompt.toLowerCase()
  for (const [key, help] of Object.entries(XPEDIOO_STEP_HELP)) {
    if (lower.includes(key) || lower.includes(`step ${key}`)) {
      return help.replace(/\*\*/g, '')
    }
  }
  const glossary = allGlossaryTerms()
  const hit = Object.keys(glossary).find((k) => lower.includes(k.toLowerCase()))
  if (hit) return `${hit}: ${glossary[hit]}`
  const screenArticle = helpArticleForScreenKey(
    pathname.match(/\/workspace\/(\w+)/)?.[1] ?? 'home',
  )
  if (screenArticle) return formatHelpArticleAsPlainReply(screenArticle, prompt)
  if (error instanceof Error && error.message.includes('not signed in')) {
    return 'Sign in to use live AI answers. You can still read Help or use Show me on screen on workspace step articles.'
  }
  if (error instanceof Error && error.message) {
    return `Live AI is unavailable (${error.message}). Open Help for this topic, or use Show me on screen on steps 1–5 and Knowledge hub.`
  }
  return 'Live AI is unavailable. Open Help for this topic, or use Show me on screen on workspace step articles.'
}