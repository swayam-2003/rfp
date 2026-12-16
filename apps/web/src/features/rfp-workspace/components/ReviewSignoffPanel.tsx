import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import {
  patchRequirement,
  patchRfpHeader,
} from '@/features/rfp-workspace/api/rfp-workspace-api'
import { DeviationRegister } from '@/features/rfp-workspace/components/DeviationRegister'
import { ReviewRequirementsQueue } from '@/features/rfp-workspace/components/ReviewRequirementsQueue'
import {
  buildReviewQuality,
  type ReviewFinding,
} from '@/features/rfp-workspace/lib/review-quality-checks'
import type { WorkspaceRfp, WorkspaceRequirement } from '@/lib/workspace/rfp-types'
import { cn } from '@/lib/utils'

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
  const [signing, setSigning] = useState(false)
  const approved = rfp.stats?.approved ?? 0
  const total = rfp.stats?.total ?? requirements.length

  const quality = useMemo(
    () => buildReviewQuality(rfp, requirements),
    [rfp, requirements],
  )

  const canSignOffRole = can('answer.approve')
  const allApproved = total > 0 && approved >= total
  const blockers = quality.blockerCount > 0
  const deviationsPending = quality.unsignedDeviationCount > 0
  const readyToSign =
    canSignOffRole && !blockers && allApproved && !deviationsPending

  async function toggleDeviationSigned(req: WorkspaceRequirement, signed: boolean) {
    if (!canSignOffRole) {
      toast.error('You cannot sign off deviations')
      return
    }
    try {
      await patchRequirement(
        rfpId,
        req.id,
        { deviationSignedOff: signed },
        getAccessToken(),
      )
      onUpdated()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Update failed')
    }
  }

  async function signOffReview() {
    if (!readyToSign) return
    setSigning(true)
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
    } finally {
      setSigning(false)
    }
  }

  return (
    <div className="space-y-5" data-tour="review-signoff">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <QualityChecksCard findings={quality.findings} />
        <SignOffCard
          approved={approved}
          total={total}
          ready={readyToSign}
          signing={signing}
          blockers={blockers}
          allApproved={allApproved}
          deviationsPending={deviationsPending}
          signedAt={rfp.reviewSignedAt}
          onSignOff={() => void signOffReview()}
        />
      </div>

      <ReviewRequirementsQueue rfpId={rfpId} requirements={requirements} />

      <div>
        <h3 className="mb-2 text-sm font-semibold">Deviation register</h3>
        <p className="mb-3 text-xs text-muted-foreground">
          Management signs off each non–fully-compliant answer before export.
          Approved answers are already in the Knowledge hub Answer library.
        </p>
        <DeviationRegister
          rfpId={rfpId}
          rows={quality.deviations}
          canSignOff={canSignOffRole}
          onToggleSigned={(req, signed) => void toggleDeviationSigned(req, signed)}
        />
      </div>
    </div>
  )
}

function QualityChecksCard({ findings }: { findings: ReviewFinding[] }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <h3 className="text-sm font-semibold">Quality checks</h3>
      <ul className="mt-3 space-y-2">
        {findings.map((item) => (
          <FindingRow key={`${item.tone}-${item.message}`} finding={item} />
        ))}
      </ul>
    </div>
  )
}

function FindingRow({ finding }: { finding: ReviewFinding }) {
  const Icon =
    finding.tone === 'error'
      ? XCircle
      : finding.tone === 'warn'
        ? AlertCircle
        : CheckCircle2
  const toneClass =
    finding.tone === 'error'
      ? 'text-destructive'
      : finding.tone === 'warn'
        ? 'text-amber-700 dark:text-amber-300'
        : 'text-emerald-700 dark:text-emerald-400'

  return (
    <li className="flex gap-2 text-sm">
      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', toneClass)} aria-hidden />
      <p className="min-w-0">{finding.message}</p>
    </li>
  )
}

function SignOffCard({
  approved,
  total,
  ready,
  signing,
  blockers,
  allApproved,
  deviationsPending,
  signedAt,
  onSignOff,
}: {
  approved: number
  total: number
  ready: boolean
  signing: boolean
  blockers: boolean
  allApproved: boolean
  deviationsPending: boolean
  signedAt?: number
  onSignOff: () => void
}) {
  const hint = blockers
    ? 'Fix red errors in Quality checks first.'
    : !allApproved
      ? `Approve every answer in step 2 (${approved}/${total} done).`
      : deviationsPending
        ? 'Tick Signed off for every deviation in the register.'
        : 'All checks clear — you can mark this RFP Ready.'

  return (
    <div className="rounded-lg border border-border bg-muted/20 p-4">
      <h3 className="text-sm font-semibold">Sign-off</h3>
      <p className="mt-2 text-2xl font-semibold tabular-nums">
        {approved}/{total}
        <span className="ml-2 text-sm font-normal text-muted-foreground">approved</span>
      </p>
      <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
      <Button
        type="button"
        className="mt-4 w-full"
        disabled={!ready || signing}
        onClick={onSignOff}
      >
        {signing ? 'Signing off…' : 'Sign off & mark ready'}
      </Button>
      {signedAt ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Last signed {new Date(signedAt).toLocaleString()}
        </p>
      ) : null}
    </div>
  )
}