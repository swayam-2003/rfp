import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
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
  const approved = rfp.stats?.approved ?? 0
  const total = rfp.stats?.total ?? requirements.length
  const deviations = requirements.filter((r) =>
    (r.compliance ?? '').toLowerCase().includes('partial'),
  )

  async function signOffReview() {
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
      <p className="text-sm text-muted-foreground">
        {approved}/{total} requirements approved
        {deviations.length ? ` · ${deviations.length} with deviations` : ''}
      </p>
      {deviations.length ? (
        <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">
          {deviations.map((r) => (
            <li key={r.id} className="rounded-md bg-muted/40 px-2 py-1">
              {r.ref}: {r.compliance}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No partial-compliance items flagged.</p>
      )}
      <Button type="button" onClick={() => void signOffReview()}>
        Sign off and mark Ready
      </Button>
    </div>
  )
}