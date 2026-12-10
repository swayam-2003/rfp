import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { patchRfpHeader } from '@/features/rfp-workspace/api/rfp-workspace-api'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'

type OutcomeEmailsPanelProps = {
  rfpId: string
  rfp: WorkspaceRfp
  onUpdated: () => void
}

export function OutcomeEmailsPanel({ rfpId, rfp, onUpdated }: OutcomeEmailsPanelProps) {
  const { getAccessToken } = useAuth()
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  async function markEmailsSent() {
    setBusy(true)
    try {
      await patchRfpHeader(rfpId, { emailsSent: true }, getAccessToken())
      toast.success('Stakeholder emails recorded')
      onUpdated()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  async function recordOutcome(outcome: 'Won' | 'Lost') {
    setBusy(true)
    try {
      await patchRfpHeader(
        rfpId,
        { stage: outcome, outcome, emailsSent: true },
        getAccessToken(),
      )
      toast.success(`Recorded ${outcome}`)
      onUpdated()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4" data-tour="emails-outcome">
      <p className="text-sm text-muted-foreground">
        {rfp.emailsSent
          ? 'Emails marked as sent.'
          : 'Confirm stakeholder emails after submission.'}
      </p>
      <Textarea
        className="min-h-24"
        placeholder="Email notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void markEmailsSent()}>
          Mark emails sent
        </Button>
        <Button type="button" disabled={busy} onClick={() => void recordOutcome('Won')}>
          Won
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => void recordOutcome('Lost')}>
          Lost
        </Button>
      </div>
    </div>
  )
}