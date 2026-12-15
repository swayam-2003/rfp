import { useCallback, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from '@/components/ui/toast'
import { patchRfpHeader } from '@/features/rfp-workspace/api/rfp-workspace-api'
import { useAuth } from '@/context/auth-context'
import {
  CLOSED_RFP_STAGES,
  pipelineColumnForStage,
  RFP_PIPELINE_COLUMNS,
  stageForPipelineColumn,
  type ClosedRfpStage,
  type PipelineColumn,
} from '@/lib/workspace/pipeline-stages'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'
import { cn } from '@/lib/utils'
import {
  openPipelineCardContextMenu,
  PipelineCardMenu,
  type MenuAnchor,
} from '@/features/pipeline/PipelineCardMenu'

type PipelineKanbanProps = {
  rfps: WorkspaceRfp[]
  onUpdated?: () => void
  className?: string
}

function daysLeftLabel(dueDate?: string): { text: string; urgent: boolean } | null {
  if (!dueDate) return null
  const due = new Date(dueDate)
  if (Number.isNaN(due.getTime())) return null
  const n = Math.ceil((due.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  if (n < 0) return { text: `${-n}d overdue`, urgent: true }
  if (n === 0) return { text: 'Due today', urgent: true }
  if (n <= 7) return { text: `${n}d left`, urgent: n <= 3 }
  return { text: `${n}d left`, urgent: false }
}

export function PipelineKanban({ rfps, onUpdated, className }: PipelineKanbanProps) {
  const { getAccessToken } = useAuth()
  const [dragRfpId, setDragRfpId] = useState<string | null>(null)
  const [overColumn, setOverColumn] = useState<PipelineColumn | null>(null)
  const [closedPick, setClosedPick] = useState<{ rfpId: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const draggingRef = useRef(false)

  const applyStage = useCallback(
    async (rfpId: string, stage: string) => {
      setSaving(true)
      try {
        await patchRfpHeader(rfpId, { stage }, getAccessToken())
        toast.success(`Moved to ${stage}`)
        onUpdated?.()
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not update stage')
      } finally {
        setSaving(false)
      }
    },
    [getAccessToken, onUpdated],
  )

  const onDropColumn = useCallback(
    (column: PipelineColumn, rfpId: string | null) => {
      if (!rfpId) return
      if (column === 'Closed') {
        setClosedPick({ rfpId })
        return
      }
      const stage = stageForPipelineColumn(column)
      if (!stage) return
      void applyStage(rfpId, stage)
    },
    [applyStage],
  )

  const visible = rfps.filter((r) => r.kind !== 'authored')

  if (!visible.length) {
    return (
      <Card className={className}>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No RFPs yet. Drop a file above, or try the sample RFP to walk through the pipeline.
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <div
        className={cn('grid gap-3 lg:grid-cols-3 xl:grid-cols-6', className)}
        data-tour="pipeline"
      >
        {RFP_PIPELINE_COLUMNS.map((column) => {
          const items = visible
            .filter((r) => pipelineColumnForStage(r.stage) === column)
            .sort((a, b) => (a.dueDate ?? 'z').localeCompare(b.dueDate ?? 'z'))
          const isOver = overColumn === column
          return (
            <Card
              key={column}
              className={cn(
                'min-h-48 transition-colors',
                isOver && 'border-primary bg-primary/5 ring-2 ring-primary/30',
              )}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                setOverColumn(column)
              }}
              onDragLeave={() => setOverColumn((c) => (c === column ? null : c))}
              onDrop={(e) => {
                e.preventDefault()
                setOverColumn(null)
                const id = e.dataTransfer.getData('application/x-rfp-id') || dragRfpId
                setDragRfpId(null)
                draggingRef.current = false
                onDropColumn(column, id || null)
              }}
            >
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-sm">
                  <span>{column}</span>
                  <Badge variant="secondary">{items.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {items.map((rfp) => (
                  <PipelineCard
                    key={rfp.id}
                    rfp={rfp}
                    draggingRef={draggingRef}
                    onUpdated={onUpdated}
                    onDragStart={() => setDragRfpId(rfp.id)}
                    onDragEnd={() => {
                      setDragRfpId(null)
                      window.setTimeout(() => {
                        draggingRef.current = false
                      }, 0)
                    }}
                  />
                ))}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Dialog open={Boolean(closedPick)} onOpenChange={(open) => !open && setClosedPick(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close this RFP</DialogTitle>
            <p className="text-sm text-muted-foreground">
              Choose how this opportunity ended. You can drag it back to an active column later if
              needed.
            </p>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {CLOSED_RFP_STAGES.map((outcome) => (
              <Button
                key={outcome}
                type="button"
                disabled={saving || !closedPick}
                onClick={() => {
                  const id = closedPick?.rfpId
                  if (!id) return
                  const stage = stageForPipelineColumn('Closed', outcome as ClosedRfpStage)
                  if (!stage) return
                  setClosedPick(null)
                  void applyStage(id, stage)
                }}
              >
                {outcome}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

function PipelineCard({
  rfp,
  draggingRef,
  onUpdated,
  onDragStart,
  onDragEnd,
}: {
  rfp: WorkspaceRfp
  draggingRef: React.MutableRefObject<boolean>
  onUpdated?: () => void
  onDragStart: () => void
  onDragEnd: () => void
}) {
  const navigate = useNavigate()
  const [menu, setMenu] = useState<MenuAnchor | null>(null)
  const stats = rfp.stats ?? {}
  const pct = stats.total ? Math.round(((stats.approved ?? 0) / stats.total) * 100) : 0
  const due = daysLeftLabel(rfp.dueDate)
  const closed = pipelineColumnForStage(rfp.stage) === 'Closed'
  const closedLabel = rfp.stage ?? 'Closed'

  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      className="group/pipeline-card relative cursor-grab rounded-md border border-border bg-card p-2 pr-7 text-sm shadow-sm active:cursor-grabbing hover:border-primary/40 hover:bg-muted/30"
      onContextMenu={(e) => openPipelineCardContextMenu(e, setMenu)}
      onDragStart={(e) => {
        draggingRef.current = true
        e.dataTransfer.setData('application/x-rfp-id', rfp.id)
        e.dataTransfer.effectAllowed = 'move'
        onDragStart()
      }}
      onDragEnd={onDragEnd}
      onClick={() => {
        if (draggingRef.current) return
        navigate(`/rfps/${rfp.id}/workspace`)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          navigate(`/rfps/${rfp.id}/workspace`)
        }
      }}
    >
      <PipelineCardMenu
        rfp={rfp}
        menu={menu}
        onOpenMenu={setMenu}
        onCloseMenu={() => setMenu(null)}
        onDeleted={onUpdated}
      />
      <div className="font-medium">{rfp.buyer ?? 'Unknown buyer'}</div>
      <div className="truncate text-xs text-muted-foreground">{rfp.title ?? ''}</div>
      {closed ? (
        <Badge className="mt-2" variant={rfp.stage === 'Won' ? 'default' : 'secondary'}>
          {closedLabel}
        </Badge>
      ) : (
        <>
          <div className="mt-2 flex items-center justify-between gap-1 text-xs text-muted-foreground">
            <span>
              {stats.total ? `${stats.approved ?? 0}/${stats.total} done` : 'Not drafted'}
            </span>
            {due ? (
              <span className={cn(due.urgent && 'font-medium text-destructive')}>{due.text}</span>
            ) : null}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width]"
              style={{ width: `${pct}%` }}
            />
          </div>
        </>
      )}
      <Link
        to={`/rfps/${rfp.id}/workspace`}
        className="mt-2 inline-block text-xs text-primary hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        Open workspace
      </Link>
    </div>
  )
}