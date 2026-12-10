import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { AssistantThread } from '@/lib/assistant-storage'

type AssistantHistoryProps = {
  threads: AssistantThread[]
  activeId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string) => void
}

function formatWhen(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  if (sameDay) {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(d)
  }
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(d)
}

export function AssistantHistory({
  threads,
  activeId,
  onSelect,
  onDelete,
}: AssistantHistoryProps) {
  return (
    <aside className="flex h-full w-[14.5rem] shrink-0 flex-col border-r border-border bg-muted/15">
      <div className="border-b border-border px-3 py-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Chat history
        </p>
      </div>
      <ul className="sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto p-2">
        {threads.length === 0 ? (
          <li className="px-2 py-6 text-center text-xs text-muted-foreground">
            No conversations yet
          </li>
        ) : (
          threads.map((thread) => (
            <li key={thread.id} className="mb-0.5">
              <button
                type="button"
                onClick={() => onSelect(thread.id)}
                className={cn(
                  'group flex w-full cursor-pointer items-start gap-1 rounded-lg px-2 py-2 text-left transition-colors hover:bg-muted/60',
                  thread.id === activeId && 'bg-primary/10',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{thread.title}</span>
                  <span className="text-[length:var(--font-size-micro)] text-muted-foreground">
                    {formatWhen(thread.updatedAt)}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100"
                  title="Delete chat"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete(thread.id)
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </button>
            </li>
          ))
        )}
      </ul>
    </aside>
  )
}