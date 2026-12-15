import { Eye, FileText, MoreHorizontal, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { deleteRfp } from '@/features/rfp-workspace/api/rfp-workspace-api'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'
import { cn } from '@/lib/utils'

export type MenuAnchor = { x: number; y: number }

type PipelineCardMenuProps = {
  rfp: WorkspaceRfp
  onDeleted?: () => void
  menu: MenuAnchor | null
  onOpenMenu: (anchor: MenuAnchor) => void
  onCloseMenu: () => void
}

export function PipelineCardMenu({
  rfp,
  onDeleted,
  menu,
  onOpenMenu,
  onCloseMenu,
}: PipelineCardMenuProps) {
  const { getAccessToken } = useAuth()
  const navigate = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node
      if (menuRef.current?.contains(target)) return
      onCloseMenu()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMenu()
    }
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [menu, onCloseMenu])

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteRfp(rfp.id, getAccessToken())
      toast.success('RFP removed from pipeline')
      setConfirmDelete(false)
      onDeleted?.()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete RFP')
    } finally {
      setDeleting(false)
    }
  }

  const label = rfp.title?.trim() || rfp.buyer?.trim() || 'this RFP'

  return (
  <>
      <button
        type="button"
        aria-label="RFP actions"
        className={cn(
          'absolute right-1 top-1 rounded-md p-1 text-muted-foreground opacity-0 shadow-sm transition-opacity',
          'hover:bg-muted hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
          'group-hover/pipeline-card:opacity-100',
          menu && 'opacity-100 bg-muted text-foreground',
        )}
        onClick={(e) => {
          e.stopPropagation()
          const rect = e.currentTarget.getBoundingClientRect()
          onOpenMenu(clampMenuPosition(rect.left, rect.bottom + 4))
        }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <MoreHorizontal className="h-3.5 w-3.5" />
      </button>

      {menu
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              className="fixed z-[200] w-48 overflow-hidden rounded-lg border border-border/80 bg-card py-1 text-sm shadow-lg ring-1 ring-black/5"
              style={{ left: menu.x, top: menu.y }}
              onContextMenu={(e) => e.preventDefault()}
            >
              <MenuItem
                icon={Eye}
                label="Open workspace"
                onSelect={() => {
                  onCloseMenu()
                  navigate(`/rfps/${rfp.id}/workspace`)
                }}
              />
              <MenuItem
                icon={FileText}
                label="View details"
                onSelect={() => {
                  onCloseMenu()
                  navigate(`/rfps/${rfp.id}`)
                }}
              />
              <div className="my-1 h-px bg-border" role="separator" />
              <MenuItem
                icon={Trash2}
                label="Delete"
                destructive
                onSelect={() => {
                  onCloseMenu()
                  setConfirmDelete(true)
                }}
              />
            </div>,
            document.body,
          )
        : null}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="max-w-md" onClick={(e) => e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle>Delete this RFP?</DialogTitle>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{label}</span> and all of its
              requirements will be removed from your workspace. This cannot be undone.
            </p>
          </DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={() => void handleDelete()}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function clampMenuPosition(x: number, y: number): MenuAnchor {
  const pad = 8
  const w = 192
  const h = 132
  return {
    x: Math.min(x, window.innerWidth - w - pad),
    y: Math.min(y, window.innerHeight - h - pad),
  }
}

export function openPipelineCardContextMenu(
  e: React.MouseEvent,
  onOpenMenu: (anchor: MenuAnchor) => void,
) {
  e.preventDefault()
  e.stopPropagation()
  onOpenMenu(clampMenuPosition(e.clientX, e.clientY))
}

function MenuItem({
  icon: Icon,
  label,
  onSelect,
  destructive,
}: {
  icon: typeof Eye
  label: string
  onSelect: () => void
  destructive?: boolean
}) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cn(
        'flex w-full items-center gap-2 px-3 py-2 text-left outline-none transition-colors',
        destructive
          ? 'text-destructive hover:bg-destructive/10 focus:bg-destructive/10'
          : 'hover:bg-muted focus:bg-muted',
      )}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
      {label}
    </button>
  )
}