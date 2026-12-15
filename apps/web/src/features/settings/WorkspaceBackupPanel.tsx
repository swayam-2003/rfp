import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { restoreWorkspaceBackup } from '@/features/rfp-workspace/api/rfp-workspace-api'

export function WorkspaceBackupPanel() {
  const { getAccessToken } = useAuth()
  const [busy, setBusy] = useState(false)

  async function onRestore(file: File) {
    setBusy(true)
    try {
      const text = await file.text()
      const backup = JSON.parse(text) as Record<string, unknown>
      const result = await restoreWorkspaceBackup(backup, getAccessToken())
      toast.success(`Restored ${result.records} records and ${result.blobs} files`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Restore failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Admins can restore a JSON backup exported from the classic app (format{' '}
        <code className="text-xs">xpedioo-rfp-studio-backup</code> or workspace backup).
        From the API folder you can also run{' '}
        <code className="text-xs">npm run restore:studio-backup</code> against the full-project
        Dec 2026 backup file.
      </p>
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        onClick={() => {
          const input = document.createElement('input')
          input.type = 'file'
          input.accept = '.json,application/json'
          input.onchange = () => {
            const file = input.files?.[0]
            if (file) void onRestore(file)
          }
          input.click()
        }}
      >
        Upload backup JSON
      </Button>
    </div>
  )
}