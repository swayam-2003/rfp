import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { patchRfpHeader } from '@/features/rfp-workspace/api/rfp-workspace-api'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'

type QualifyPanelProps = {
  rfpId: string
  rfp: WorkspaceRfp
  onUpdated: () => void
}

export function QualifyPanel({ rfpId, rfp, onUpdated }: QualifyPanelProps) {
  const { getAccessToken } = useAuth()
  const [goDecision, setGoDecision] = useState(rfp.goDecision ?? '')
  const [goReason, setGoReason] = useState(rfp.goReason ?? '')

  async function saveGo(decision: 'Go' | 'No Go') {
    try {
      await patchRfpHeader(
        rfpId,
        {
          goDecision: decision,
          goReason,
          stage: decision === 'Go' ? 'Drafting' : 'No Go',
        },
        getAccessToken(),
      )
      setGoDecision(decision)
      toast.success(decision === 'Go' ? 'Marked Go — start drafting' : 'Marked No Go')
      onUpdated()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Update failed')
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Buyer" value={rfp.buyer ?? ''} />
        <Field label="Due date" value={rfp.dueDate ?? ''} />
      </div>
      <div>
        <label className="text-xs font-medium">Summary</label>
        <Textarea className="mt-1 min-h-24" defaultValue={rfp.summary ?? ''} readOnly />
      </div>
      <div>
        <label className="text-xs font-medium" htmlFor="go-reason">
          Go / No-Go notes
        </label>
        <Textarea
          id="go-reason"
          className="mt-1"
          value={goReason}
          onChange={(e) => setGoReason(e.target.value)}
          placeholder="Why bid or pass?"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2" data-tour="gonogo">
        <Button type="button" onClick={() => void saveGo('Go')}>
          Go — draft answers
        </Button>
        <Button type="button" variant="outline" onClick={() => void saveGo('No Go')}>
          No Go
        </Button>
        {goDecision ? (
          <span className="text-sm text-muted-foreground">Decision: {goDecision}</span>
        ) : null}
      </div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <label className="text-xs font-medium">{label}</label>
      <Input className="mt-1" value={value} readOnly />
    </div>
  )
}