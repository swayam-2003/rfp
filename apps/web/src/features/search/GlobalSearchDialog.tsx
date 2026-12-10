import { Bot, Command, MessageSquare, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { QueryErrorState } from '@/components/feedback/QueryErrorState'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth-context'
import { useAssistant } from '@/context/assistant-context'
import { useSearchDialog } from '@/context/search-dialog-context'
import { apiRequest } from '@/lib/api-client'
import { ASSISTANT_NAME } from '@/lib/assistant-brand'
import { cn } from '@/lib/utils'

type SearchHit = {
  id: string
  text: string
  score: number
  sourceType: string
  sourceId: string
}

function shortcutLabel() {
  const isMac =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)
  return { isMac, text: isMac ? '⌘K' : 'Ctrl+K' }
}

export function GlobalSearchTrigger({
  className,
  onOpen,
}: {
  className?: string
  onOpen: () => void
}) {
  const { isMac, text } = shortcutLabel()

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={onOpen}
        className={cn(
          'hidden h-10 min-w-[13.75rem] cursor-pointer items-center justify-between gap-3 border-border bg-card px-3 text-muted-foreground hover:bg-muted/50 hover:text-foreground md:flex',
          className,
        )}
        aria-label="Open search"
      >
        <span className="truncate text-sm font-medium">Search RFPs, knowledge…</span>
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border border-border bg-muted/80 px-1.5 font-mono text-[length:var(--font-size-micro)] font-medium">
          {isMac ? <Command className="h-3 w-3" aria-hidden /> : null}
          {isMac ? 'K' : text}
        </kbd>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onOpen}
        className="h-10 w-10 cursor-pointer md:hidden"
        aria-label="Open search"
      >
        <span className="sr-only">Search</span>
        <Search className="h-5 w-5" aria-hidden />
      </Button>
    </>
  )
}

const ASSISTANT_ALIASES = [
  'victor',
  'chatbot',
  'assistant',
  'chat',
  'copilot',
  'ai help',
  ASSISTANT_NAME.toLowerCase(),
]

function matchesAssistantQuery(q: string) {
  const needle = q.toLowerCase()
  return ASSISTANT_ALIASES.some((a) => a.includes(needle) || needle.includes(a))
}

export function GlobalSearchDialog() {
  const navigate = useNavigate()
  const { open, setOpen, closeSearch } = useSearchDialog()
  const { fabVisible, showFabAndOpen, setFabVisibleState } = useAssistant()
  const { getAccessToken, isAuthenticated } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<SearchHit[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [searchPass, setSearchPass] = useState(0)

  const trimmed = query.trim()

  useEffect(() => {
    if (!open) return
    const id = window.requestAnimationFrame(() => inputRef.current?.focus())
    return () => window.cancelAnimationFrame(id)
  }, [open])

  useEffect(() => {
    if (!open || !isAuthenticated) return
    if (trimmed.length < 2) {
      setHits(null)
      setError(null)
      setLoading(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      apiRequest<SearchHit[]>(
        `/search?q=${encodeURIComponent(trimmed)}`,
        { token: getAccessToken(), signal: controller.signal },
      )
        .then((data) => {
          setHits(data)
          setError(null)
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return
          setHits(null)
          setError(err)
        })
        .finally(() => setLoading(false))
    }, 250)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, trimmed, isAuthenticated, getAccessToken, searchPass])

  function handleClose() {
    closeSearch()
    setQuery('')
    setHits(null)
    setError(null)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) handleClose()
        else setOpen(true)
      }}
    >
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[35rem]">
        <DialogHeader className="space-y-1 border-b border-border px-4 py-3 pr-12 text-left">
          <DialogTitle className="text-base font-semibold">Search workspace</DialogTitle>
        </DialogHeader>
        <div className="border-b border-border px-3 py-2.5">
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="RFPs, knowledge, documents…"
            className="h-10 cursor-text pl-3"
            aria-label="Search query"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && trimmed.length >= 2) {
                navigate(`/search?q=${encodeURIComponent(trimmed)}`)
                handleClose()
              }
            }}
          />
        </div>
        <div className="max-h-[min(26.25rem,55vh)] overflow-y-auto overscroll-contain px-3 py-3">
          {trimmed.length < 2 || matchesAssistantQuery(trimmed) ? (
            <div className="mb-3 space-y-1">
              <p className="px-1 text-[length:var(--font-size-micro)] font-semibold uppercase tracking-wide text-muted-foreground">
                Commands
              </p>
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted/60"
                onClick={() => {
                  showFabAndOpen()
                  handleClose()
                }}
              >
                <MessageSquare className="h-4 w-4 text-primary" aria-hidden />
                <span>
                  {fabVisible ? `Open ${ASSISTANT_NAME}` : `Show ${ASSISTANT_NAME} & open`}
                </span>
              </button>
              {!fabVisible ? (
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted/60"
                  onClick={() => {
                    setFabVisibleState(true)
                    handleClose()
                  }}
                >
                  <Bot className="h-4 w-4 text-primary" aria-hidden />
                  <span>Show assistant button only</span>
                </button>
              ) : null}
              <Link
                to="/assistant"
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm hover:bg-muted/60"
                onClick={handleClose}
              >
                <Bot className="h-4 w-4 text-muted-foreground" aria-hidden />
                Assistant settings page
              </Link>
            </div>
          ) : null}
          {trimmed.length < 2 ? (
            <p className="px-1 py-4 text-center text-sm text-muted-foreground">
              Type to search the workspace, or try{' '}
              <strong className="font-medium">{ASSISTANT_NAME.toLowerCase()}</strong>.
            </p>
          ) : null}
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Searching…</p>
          ) : null}
          {error ? (
            <QueryErrorState
              error={error}
              title="Search failed"
              onRetry={() => setSearchPass((n) => n + 1)}
              className="border-0 bg-transparent py-4"
            />
          ) : null}
          {!loading && !error && trimmed.length >= 2 && hits?.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No results.</p>
          ) : null}
          {hits?.map((hit) => (
            <button
              key={hit.id}
              type="button"
              className="flex w-full cursor-pointer flex-col gap-0.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted/60"
              onClick={() => {
                navigate(`/search?q=${encodeURIComponent(trimmed)}`)
                handleClose()
              }}
            >
              <span className="font-medium text-foreground">{hit.text}</span>
              <span className="text-xs text-muted-foreground">
                {hit.sourceType} · score {hit.score.toFixed(2)}
              </span>
            </button>
          ))}
          {trimmed.length >= 2 && !loading ? (
            <div className="mt-2 border-t border-border pt-2">
              <Link
                to={`/search?q=${encodeURIComponent(trimmed)}`}
                className="block cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-primary/5"
                onClick={handleClose}
              >
                Open full search page
              </Link>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}