import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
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

export function ComplianceExportPanel({ rfpId, rfp, onUpdated }: ComplianceExportPanelProps) {
  const { getAccessToken } = useAuth()
  const [busy, setBusy] = useState(false)

  async function downloadMatrix() {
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
        Export the compliance matrix for {rfp.buyer ?? 'this opportunity'}. Stage:{' '}
        {rfp.stage ?? '—'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          data-tour="export-download"
          disabled={busy}
          onClick={() => void downloadMatrix()}
        >
          Download compliance matrix (.xlsx)
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void markSubmitted()}>
          Mark submitted
        </Button>
      </div>
    </div>
  )
}