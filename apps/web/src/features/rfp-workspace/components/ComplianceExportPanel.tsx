import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import {
  downloadComplianceMatrix,
  patchRfpHeader,
} from '@/features/rfp-workspace/api/rfp-workspace-api'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'

type ComplianceExportPanelProps = {
  rfpId: string
  rfp: WorkspaceRfp
  onUpdated: () => void
}

export function ComplianceExportPanel({
  rfpId,
  rfp,
  onUpdated,
}: ComplianceExportPanelProps) {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const [busy, setBusy] = useState(false)
  const canExport = can('export')

  async function downloadMatrix() {
    if (!canExport) {
      toast.error('You do not have export permission')
      return
    }
    setBusy(true)
    try {
      const blob = await downloadComplianceMatrix(rfpId, getAccessToken())
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `compliance-${rfp.title ?? rfpId}.xlsx`
      link.click()
      URL.revokeObjectURL(url)
      toast.success('Compliance matrix downloaded')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Download failed')
    } finally {
      setBusy(false)
    }
  }

  async function markSubmitted() {
    if (!canExport) return
    setBusy(true)
    try {
      await patchRfpHeader(rfpId, { stage: 'Submitted' }, getAccessToken())
      toast.success('Marked as submitted')
      onUpdated()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Download the compliance matrix for{' '}
        <span className="font-medium text-foreground">
          {rfp.buyer ?? 'this opportunity'}
        </span>
        . Current stage: {rfp.stage ?? '—'}.
      </p>
      <div className="rounded-md border border-border bg-muted/20 p-4 text-sm">
        <div className="font-medium">What you export</div>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
          <li>Requirement / question text</li>
          <li>Answer body (same shape as Answer library)</li>
          <li>Compliance tags and status</li>
        </ul>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          data-tour="export-download"
          disabled={busy || !canExport}
          onClick={() => void downloadMatrix()}
        >
          Download compliance matrix (.xlsx)
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy || !canExport}
          onClick={() => void markSubmitted()}
        >
          Mark submitted
        </Button>
      </div>
    </div>
  )
}
