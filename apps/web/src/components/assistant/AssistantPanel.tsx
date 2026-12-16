import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AssistantCharacterBlob } from '@/components/assistant/AssistantCharacterBlob'
import {
  History,
  Loader2,
  Maximize2,
  Minimize2,
  Plus,
  Send,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLocation, useSearchParams } from 'react-router'
import { useAssistant } from '@/context/assistant-context'
import { tourKeyFromPath, useOptionalScreenTour } from '@/context/screen-tour-context'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import type { WorkspaceRequirement, WorkspaceRfp } from '@/lib/workspace/rfp-types'
import { xpediOoContextLine } from '@/lib/xpedioo-context-line'
import {
  buildHelpGroundedUserPrompt,
  helpArticleForScreenKey,
  helpArticleFromLocation,
} from '@/lib/xpedioo-help-context'
import { isKnownScreenTour } from '@/features/screen-tour/screen-tours'
import { toast } from '@/components/ui/toast'
import { ASSISTANT_NAME } from '@/lib/assistant-brand'
import {
  computePanelPlacement,
  resolveFloatingShellSize,
  type FabPlacement,
  type FabSafeArea,
} from '@/lib/fab-placement'
import { remToPx } from '@/lib/rem'
import { cn } from '@/lib/utils'
import { AssistantHistory } from './AssistantHistory'
import './assistant-chrome.css'

const PANEL_FLOAT_WIDTH_REM = 25
const PANEL_FLOAT_WIDTH_HISTORY_REM = 45
const PANEL_FLOAT_HEIGHT_REM = 35

type AssistantPanelProps = {
  placement: FabPlacement
  safeArea: FabSafeArea
  blobSizePx: number
  isMobile: boolean
}

export function AssistantPanel({
  placement,
  safeArea,
  blobSizePx,
  isMobile,
}: AssistantPanelProps) {
  const {
    panelOpen,
    setPanelOpen,
    historyOpen,
    setHistoryOpen,
    expanded,
    setExpanded,
    threads,
    activeThread,
    startNewThread,
    selectThread,
    removeThread,
    sendMessage,
    askXpediOo,
    thinking,
    selectedRequirementId,
  } = useAssistant()
  const screenTour = useOptionalScreenTour()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const helpDocId = pathname.startsWith('/help') ? searchParams.get('doc') : null
  const screenKey = tourKeyFromPath(pathname)
  const helpArticle = helpArticleFromLocation(pathname, helpDocId)
  const tourAllowed =
    isKnownScreenTour(screenKey) &&
  ['qualify', 'answer', 'review', 'export', 'emails', 'knowledge'].includes(screenKey)
  const { data: rfps = [] } = useLiveDocumentCollection<WorkspaceRfp>('rfps')
  const workspaceRfpId = pathname.match(/\/rfps\/([^/]+)/)?.[1]
  const workspaceRfp = workspaceRfpId
    ? rfps.find((row) => row.id === workspaceRfpId)
    : undefined
  const reqPath = workspaceRfpId ? `rfps/${workspaceRfpId}/reqs` : ''
  const { data: requirements = [] } =
    useLiveDocumentCollection<WorkspaceRequirement>(reqPath)
  const selectedRequirement =
    requirements.find((r) => r.id === selectedRequirementId) ?? null
  const contextLine = xpediOoContextLine({
    screenKey,
    pathname,
    helpArticleTitle: helpArticle?.title,
    rfp: workspaceRfp,
    selectedRequirement,
  })
  const answerStep = pathname.includes('/workspace/answer')
  const startTour = (key?: string) => {
    if (screenTour) {
      screenTour.startTour(key)
      return
    }
    toast.error('Screen tour is unavailable. Refresh the page.')
  }

  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!panelOpen) return
    const id = window.requestAnimationFrame(() => inputRef.current?.focus())
    return () => window.cancelAnimationFrame(id)
  }, [panelOpen, activeThread?.id])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeThread?.messages.length, thinking, panelOpen])

  const preferredWidth = remToPx(
    historyOpen ? PANEL_FLOAT_WIDTH_HISTORY_REM : PANEL_FLOAT_WIDTH_REM,
  )
  const preferredHeight = remToPx(PANEL_FLOAT_HEIGHT_REM)
  const floatingSize = useMemo(
    () => resolveFloatingShellSize(preferredWidth, preferredHeight, safeArea),
    [preferredHeight, preferredWidth, safeArea],
  )

  const floatingStyle = useMemo((): CSSProperties | undefined => {
    if (expanded || isMobile) return undefined
    const insets = computePanelPlacement(
      placement,
      floatingSize.width,
      floatingSize.height,
      safeArea,
      blobSizePx,
    )
    return {
      width: floatingSize.width,
      height: floatingSize.height,
      bottom: insets.bottomPx,
      right: insets.rightPx,
    }
  }, [blobSizePx, expanded, floatingSize.height, floatingSize.width, isMobile, placement, safeArea])

  if (!panelOpen) return null

  const messages = activeThread?.messages ?? []

  function submit() {
    if (!draft.trim() || thinking) return
    sendMessage(draft)
    setDraft('')
  }

  return (
    <div
      className={cn(
        'assistant-panel',
        expanded && 'assistant-panel--expanded',
        !expanded && 'assistant-panel--floating',
        !expanded && historyOpen && 'assistant-panel--with-history',
      )}
      style={floatingStyle}
      role="dialog"
      aria-label={ASSISTANT_NAME}
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-border/60 bg-muted/20 px-3 py-2.5">
        <div className="shrink-0" aria-hidden>
          <AssistantCharacterBlob sizePx={Math.round(remToPx(2.25))} glowEnabled={false} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">Ask XpediOo</p>
          <p className="truncate text-xs text-muted-foreground" title={contextLine}>
            {contextLine}
          </p>
        </div>
        <div className="flex items-center gap-0.5">
          <IconBtn
            label="Chat history"
            active={historyOpen}
            onClick={() => setHistoryOpen(!historyOpen)}
          >
            <History className="h-4 w-4" strokeWidth={2.25} />
          </IconBtn>
          <IconBtn label="New chat" onClick={startNewThread}>
            <Plus className="h-4 w-4" strokeWidth={2.25} />
          </IconBtn>
          <IconBtn
            label={expanded ? 'Restore size' : 'Expand'}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <Minimize2 className="h-4 w-4" strokeWidth={2.25} />
            ) : (
              <Maximize2 className="h-4 w-4" strokeWidth={2.25} />
            )}
          </IconBtn>
          <IconBtn label="Close" onClick={() => setPanelOpen(false)}>
            <X className="h-4 w-4" strokeWidth={2.25} />
          </IconBtn>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {historyOpen ? (
          <AssistantHistory
            threads={threads}
            activeId={activeThread?.id ?? null}
            onSelect={selectThread}
            onDelete={removeThread}
          />
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="sidebar-nav-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground">
                Hi! I am XpediOo. I answer from Help and your current screen — RFP steps,
                Knowledge hub, settings, and glossary terms.
              </div>
            ) : null}
            {messages.map((msg) => (
              <p
                key={msg.id}
                className={cn(
                  'max-w-[92%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                  msg.role === 'user'
                    ? 'ml-auto bg-primary text-primary-foreground'
                    : 'mr-auto border border-border bg-card text-foreground',
                )}
              >
                {msg.content}
              </p>
            ))}
            {thinking ? (
              <p className="mr-auto flex items-center gap-2 rounded-2xl border border-border bg-card px-3.5 py-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Thinking…
              </p>
            ) : null}
            <div ref={endRef} />
          </div>

          <div className="flex shrink-0 flex-wrap gap-1.5 border-t border-border px-3 py-2">
            <QuickChip
              label="Explain this step"
              onClick={() => {
                const article =
                  helpArticle ?? helpArticleForScreenKey(screenKey)
                if (article) {
                  askXpediOo(
                    buildHelpGroundedUserPrompt(
                      article,
                      'Explain this screen or help topic for me. What should I do here?',
                    ),
                    'Explain this step',
                  )
                  return
                }
                askXpediOo(
                  `Explain where I am in RFP Studio (${screenKey}) and what to do next.`,
                  'Explain this step',
                )
              }}
            />
            {answerStep && selectedRequirement ? (
              <QuickChip
                label="Explain this requirement"
                onClick={() =>
                  askXpediOo(
                    `Explain this requirement in plain words: what is the buyer really asking, what would a strong answer include, and give a short model answer.\nRequirement ${selectedRequirement.ref ?? ''}: ${selectedRequirement.text}`,
                    'Explain this requirement',
                  )
                }
              />
            ) : null}
            {tourAllowed ? (
              <QuickChip label="Show me how" onClick={() => startTour(screenKey)} />
            ) : null}
            <QuickChip
              label="What should I do next?"
              onClick={() => {
                const article =
                  helpArticle ?? helpArticleForScreenKey(screenKey)
                const instruction = workspaceRfp
                  ? `Given the open RFP (${workspaceRfp.buyer || workspaceRfp.title || 'this bid'}), what should I do next on this screen? Name specific buttons.`
                  : 'What should I do next on this screen? Name specific buttons or Help topics.'
                askXpediOo(
                  article
                    ? buildHelpGroundedUserPrompt(article, instruction)
                    : instruction,
                  'What should I do next?',
                )
              }}
            />
          </div>

          <form
            className="flex shrink-0 gap-2 border-b-0 border-t border-border px-3 py-3"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <Input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Message ${ASSISTANT_NAME}…`}
              className="h-10 flex-1"
              disabled={thinking}
            />
            <Button
              type="submit"
              size="icon"
              className="h-10 w-10 shrink-0 rounded-full"
              disabled={thinking || !draft.trim()}
              aria-label="Send"
            >
              <Send className="h-4 w-4" strokeWidth={2.25} />
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

function QuickChip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
      onClick={onClick}
    >
      {label}
    </button>
  )
}

function IconBtn({
  label,
  onClick,
  active,
  children,
}: {
  label: string
  onClick: () => void
  active?: boolean
  children: ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn('h-8 w-8 cursor-pointer', active && 'bg-primary/10 text-primary')}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}