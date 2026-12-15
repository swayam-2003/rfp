import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import { patchRfpHeader } from '@/features/rfp-workspace/api/rfp-workspace-api'
import type { WorkspaceRfp, WorkspaceRequirement } from '@/lib/workspace/rfp-types'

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

  async function signOffReview() {
    if (!can('answer.approve')) {
      toast.error('You cannot sign off this review')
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
      <Button type="button" onClick={() => void signOffReview()}>
        Sign off and mark Ready
      </Button>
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
