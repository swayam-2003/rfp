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
import { useAssistant } from '@/context/assistant-context'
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
    thinking,
  } = useAssistant()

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
          <p className="truncate text-sm font-semibold">{ASSISTANT_NAME}</p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
            Preview · local history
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
                Ask about RFP intake, categories, documents, or your pipeline. Responses are
                mocked until the helpdesk API is connected.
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

          <form
            className="flex shrink-0 gap-2 border-t border-border px-3 py-3"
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