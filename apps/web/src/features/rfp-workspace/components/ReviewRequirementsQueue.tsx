import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  ComplianceChip,
  StatusBadge,
} from '@/features/rfp-workspace/components/answer-workspace-ui'
import { isDeviationCompliance } from '@/features/rfp-workspace/lib/review-quality-checks'
import { requirementPreviewLine } from '@/features/rfp-workspace/lib/format-requirement-text'
import type { WorkspaceRequirement } from '@/lib/workspace/rfp-types'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 40

type QueueFilter = 'open' | 'all' | 'approved' | 'deviations'

function displayRef(r: WorkspaceRequirement): string {
  if (r.ref?.trim()) return r.ref.trim()
  if (r.n != null) return `Row ${r.n}`
  return r.id.slice(0, 8)
}

function filterRows(
  rows: WorkspaceRequirement[],
  filter: QueueFilter,
  query: string,
): WorkspaceRequirement[] {
  let list = rows
  if (filter === 'open') {
    list = list.filter((r) => (r.status ?? '') !== 'approved')
  } else if (filter === 'approved') {
    list = list.filter((r) => r.status === 'approved')
  } else if (filter === 'deviations') {
    list = list.filter((r) => isDeviationCompliance(r.compliance))
  }
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter((r) =>
    `${displayRef(r)} ${r.section} ${r.text} ${r.answer} ${r.compliance}`
      .toLowerCase()
      .includes(q),
  )
}

export function ReviewRequirementsQueue({
  rfpId,
  requirements,
}: {
  rfpId: string
  requirements: WorkspaceRequirement[]
}) {
  const [filter, setFilter] = useState<QueueFilter>('open')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)

  const sorted = useMemo(
    () => [...requirements].sort((a, b) => (a.n ?? 0) - (b.n ?? 0)),
    [requirements],
  )

  const filtered = useMemo(
    () => filterRows(sorted, filter, query),
    [filter, query, sorted],
  )

  useEffect(() => {
    setPage(0)
  }, [filter, query])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const start = safePage * PAGE_SIZE
  const pageRows = filtered.slice(start, start + PAGE_SIZE)

  const counts = useMemo(() => {
    const open = sorted.filter((r) => (r.status ?? '') !== 'approved').length
    const approved = sorted.filter((r) => r.status === 'approved').length
    const deviations = sorted.filter((r) =>
      isDeviationCompliance(r.compliance),
    ).length
    return { all: sorted.length, open, approved, deviations }
  }, [sorted])

  const filters: Array<{ id: QueueFilter; label: string; count: number }> = [
    { id: 'open', label: 'Still open', count: counts.open },
    { id: 'all', label: 'All', count: counts.all },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'deviations', label: 'Deviations', count: counts.deviations },
  ]

  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold">Requirements</h3>
        <p className="text-xs text-muted-foreground">
          Every question and answer for this RFP. Open a row in Answer to edit or
          approve.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1">
          {filters.map((f) => (
            <Button
              key={f.id}
              type="button"
              size="sm"
              variant={filter === f.id ? 'default' : 'outline'}
              className="h-8"
              onClick={() => setFilter(f.id)}
            >
              {f.label}
              <span className="ml-1.5 tabular-nums opacity-80">({f.count})</span>
            </Button>
          ))}
        </div>
        <Input
          placeholder="Search ref, text, answer…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="max-w-xs"
        />
      </div>

      <ul className="max-h-[32rem] space-y-2 overflow-y-auto rounded-lg border border-border bg-card p-2">
        {pageRows.length ? (
          pageRows.map((row) => (
            <RequirementReviewRow key={row.id} rfpId={rfpId} row={row} />
          ))
        ) : (
          <li className="px-3 py-8 text-center text-sm text-muted-foreground">
            No requirements match this filter.
          </li>
        )}
      </ul>

      {filtered.length > PAGE_SIZE ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground">
            Showing {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of{' '}
            {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={safePage <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
              Previous
            </Button>
            <span className="px-2 tabular-nums text-muted-foreground">
              Page {safePage + 1} / {pageCount}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={safePage >= pageCount - 1}
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      ) : filtered.length ? (
        <p className="text-xs text-muted-foreground">{filtered.length} shown</p>
      ) : null}
    </section>
  )
}

function RequirementReviewRow({
  rfpId,
  row,
}: {
  rfpId: string
  row: WorkspaceRequirement
}) {
  const answer = (row.answer ?? '').trim()
  const ref = displayRef(row)

  return (
    <li>
      <Link
        to={`/rfps/${rfpId}/workspace/answer?req=${row.id}`}
        className={cn(
          'block rounded-lg border border-border/80 px-3 py-2.5 transition-colors',
          'hover:border-primary/30 hover:bg-muted/30',
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-primary">{ref}</span>
          <StatusBadge status={row.status} />
          {row.compliance ? (
            <ComplianceChip compliance={row.compliance} />
          ) : null}
          {row.mandatory ? (
            <span className="text-[10px] font-medium uppercase text-destructive">
              Mandatory
            </span>
          ) : null}
        </div>
        <p className="mt-1.5 text-sm leading-snug text-foreground">
          {requirementPreviewLine(row.text ?? '', 280)}
        </p>
        {answer ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground/80">Answer: </span>
            {requirementPreviewLine(answer, 200)}
          </p>
        ) : (
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">No answer yet</p>
        )}
      </Link>
    </li>
  )
}