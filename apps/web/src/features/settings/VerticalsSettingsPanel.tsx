import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import { writeWorkspaceDocument } from '@/lib/workspace/document-store-api'

type Vertical = {
  id: string
  name?: string
  approach?: string
  regs?: string
  priorities?: string
  modules?: string
  evaluation?: string
}

const FIELDS: Array<{ key: keyof Omit<Vertical, 'id'>; label: string; multi?: boolean }> = [
  { key: 'name', label: 'Vertical name' },
  { key: 'approach', label: 'Default approach', multi: true },
  { key: 'regs', label: 'Regulations / standards' },
  { key: 'priorities', label: 'Buyer priorities' },
  { key: 'modules', label: 'Modules typically proposed' },
  { key: 'evaluation', label: 'Evaluation notes', multi: true },
]

export function VerticalsSettingsPanel() {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const editable = can('settings.manage')
  const { data: verticals = [], refetch } =
    useLiveDocumentCollection<Vertical>('verticals')
  const [editing, setEditing] = useState<Vertical | null>(null)
  const [saving, setSaving] = useState(false)

  async function save(v: Vertical) {
    setSaving(true)
    try {
      const { id, ...data } = v
      await writeWorkspaceDocument(
        { op: 'set', path: 'verticals', id, data: { ...data, updatedAt: Date.now() } },
        getAccessToken(),
      )
      toast.success('Vertical saved')
      setEditing(null)
      void refetch()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string) {
    try {
      await writeWorkspaceDocument(
        { op: 'delete', path: 'verticals', id },
        getAccessToken(),
      )
      toast.success('Vertical removed')
      void refetch()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed')
    }
  }

  function startNew() {
    setEditing({
      id: crypto.randomUUID().replace(/-/g, '').slice(0, 16),
      name: '',
      approach: '',
      regs: '',
      priorities: '',
      modules: '',
      evaluation: '',
    })
  }

  return (
    <div className="max-w-4xl space-y-4">
      {verticals.length > 0 ? (
        <div className="space-y-2">
          {verticals.map((v) => (
            <div
              key={v.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3"
            >
              <div>
                <div className="font-medium">{v.name || 'Unnamed vertical'}</div>
                {v.regs ? (
                  <div className="text-xs text-muted-foreground">{v.regs}</div>
                ) : null}
              </div>
              {editable ? (
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditing({ ...v })}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void remove(v.id)}
                  >
                    ×
                  </Button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          No verticals configured yet. Add one to tailor AI approach per industry.
        </p>
      )}

      {editable && !editing ? (
        <Button type="button" variant="secondary" onClick={startNew}>
          + Add vertical
        </Button>
      ) : null}

      {editing ? (
        <div className="rounded-lg border border-border bg-card p-4 space-y-3">
          <h4 className="text-sm font-semibold">
            {editing.name ? `Edit: ${editing.name}` : 'New vertical'}
          </h4>
          {FIELDS.map((f) =>
            f.multi ? (
              <div key={f.key}>
                <label className="text-xs font-medium">{f.label}</label>
                <Textarea
                  className="mt-1 min-h-20"
                  value={(editing[f.key] as string) ?? ''}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, [f.key]: e.target.value } : prev,
                    )
                  }
                />
              </div>
            ) : (
              <div key={f.key}>
                <label className="text-xs font-medium">{f.label}</label>
                <Input
                  className="mt-1"
                  value={(editing[f.key] as string) ?? ''}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, [f.key]: e.target.value } : prev,
                    )
                  }
                />
              </div>
            ),
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              disabled={saving || !editing.name?.trim()}
              onClick={() => void save(editing)}
            >
              {saving ? 'Saving…' : 'Save'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
