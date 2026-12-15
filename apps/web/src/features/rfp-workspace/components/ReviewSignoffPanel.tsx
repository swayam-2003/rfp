import { useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import { patchRfpHeader } from '@/features/rfp-workspace/api/rfp-workspace-api'
import type { WorkspaceRfp, WorkspaceRequirement } from '@/lib/workspace/rfp-types'
import { cn } from '@/lib/utils'

type QualityItem = { id: string; ref: string; message: string }

const PLACEHOLDER_RE = /\b(TBD|XXX|TODO)\b|\[\s*\]/i
const QUARTER_YEAR_RE = /\b(Q[1-4]\s*['\/]?\s*\d{2,4}|\d{4})\b/

function computeChecks(requirements: WorkspaceRequirement[]) {
  const blockers: QualityItem[] = []
  const warnings: QualityItem[] = []

  for (const r of requirements) {
    const ref = r.ref || `#${r.n ?? r.id}`
    const answer = (r.answer ?? '').trim()
    const compliance = (r.compliance ?? '').toLowerCase()
    const status = (r.status ?? '').toLowerCase()

    if (r.mandatory && !answer) {
      blockers.push({ id: r.id, ref, message: 'Mandatory requirement unanswered' })
    }

    if (answer && PLACEHOLDER_RE.test(answer)) {
      blockers.push({ id: r.id, ref, message: 'Answer contains placeholder (TBD/XXX/TODO/[])' })
    }

    if (status !== 'approved' && answer) {
      warnings.push({ id: r.id, ref, message: 'Answer not yet approved' })
    }

    const isDeviation =
      compliance.includes('partial') ||
      compliance.includes('custom') ||
      compliance.includes('third') ||
      compliance.includes('not compliant')
    if (isDeviation) {
      const notes = (r as Record<string, unknown>).notes ?? (r as Record<string, unknown>).deviation ?? ''
      if (typeof notes === 'string' && notes.length < 40) {
        warnings.push({
          id: r.id,
          ref,
          message: `Deviation explanation too short (${notes.length} chars, need ≥40)`,
        })
      }
    }

    if (compliance.includes('roadmap') && !QUARTER_YEAR_RE.test(answer)) {
      warnings.push({
        id: r.id,
        ref,
        message: 'Roadmap compliance without quarter/year in answer',
      })
    }
  }

  return { blockers, warnings }
}

type ReviewSignoffPanelProps = {
  rfpId: string
  rfp: WorkspaceRfp
  requirements: WorkspaceRequirement[]
  onUpdated: () => void
}

export function ReviewSignoffPanel({
  rfpId,
  rfp,
  requirements,
  onUpdated,
}: ReviewSignoffPanelProps) {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const approved = rfp.stats?.approved ?? 0
  const total = rfp.stats?.total ?? requirements.length

  const deviations = requirements.filter((r) => {
    const c = (r.compliance ?? '').toLowerCase()
    return (
      c.includes('partial') ||
      c.includes('custom') ||
      c.includes('third') ||
      c.includes('roadmap') ||
      c.includes('not compliant')
    )
  })

  const needs = requirements.filter(
    (r) =>
      (r.status ?? '') !== 'approved' ||
      (r.compliance ?? '').toLowerCase().includes('needs'),
  )

  const { blockers, warnings } = useMemo(
    () => computeChecks(requirements),
    [requirements],
  )

  const hasBlockers = blockers.length > 0

  async function signOffReview() {
    if (!can('answer.approve')) {
      toast.error('You cannot sign off this review')
      return
    }
    if (hasBlockers) {
      toast.error('Resolve all blockers before signing off')
      return
    }
    if (approved < total) {
      toast.error(`Approve all requirements first (${approved}/${total})`)
      return
    }
    try {
      await patchRfpHeader(
        rfpId,
        { stage: 'Ready', reviewSignedAt: Date.now() },
        getAccessToken(),
      )
      toast.success('Review signed off — ready to export')
      onUpdated()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Sign-off failed')
    }
  }

  return (
    <div className="space-y-4" data-tour="review-signoff">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Approved" value={`${approved}/${total}`} />
        <Stat label="Still open" value={String(needs.length)} />
        <Stat label="Deviations" value={String(deviations.length)} />
      </div>

      {blockers.length > 0 ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4">
          <h4 className="text-sm font-semibold text-destructive">
            Blockers · {blockers.length}
          </h4>
          <p className="mb-2 text-xs text-muted-foreground">
            These must be resolved before sign-off.
          </p>
          <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
            {blockers.map((b) => (
              <li
                key={`${b.id}-${b.message}`}
                className="rounded-md bg-destructive/10 px-3 py-1.5"
              >
                <span className="font-medium">{b.ref}</span>{' '}
                <span className="text-muted-foreground">{b.message}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {warnings.length > 0 ? (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
          <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
            Warnings · {warnings.length}
          </h4>
          <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
            {warnings.map((w) => (
              <li
                key={`${w.id}-${w.message}`}
                className="rounded-md bg-amber-500/10 px-3 py-1.5"
              >
                <span className="font-medium">{w.ref}</span>{' '}
                <span className="text-muted-foreground">{w.message}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="text-sm text-muted-foreground">
        Check deviations before sign-off. Fully approved answers are already in the
        Knowledge hub Answer library.
      </p>
      {deviations.length ? (
        <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
          {deviations.map((r) => (
            <li key={r.id} className="rounded-md bg-muted/40 px-3 py-2">
              <span className="font-medium">{r.ref || r.n}</span>{' '}
              <span className="text-muted-foreground">{r.compliance}</span>
              <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {r.text}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No deviation / partial-compliance items flagged.
        </p>
      )}
      <Button
        type="button"
        disabled={hasBlockers}
        className={cn(hasBlockers && 'opacity-50')}
        onClick={() => void signOffReview()}
      >
        Sign off and mark Ready
      </Button>
      {hasBlockers ? (
        <p className="text-xs text-destructive">
          Sign-off disabled — resolve {blockers.length} blocker
          {blockers.length > 1 ? 's' : ''} first.
        </p>
      ) : null}
      {rfp.reviewSignedAt ? (
        <p className="text-xs text-muted-foreground">
          Signed {new Date(rfp.reviewSignedAt).toLocaleString()}
        </p>
      ) : null}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-muted/20 px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </div>
  )
}
