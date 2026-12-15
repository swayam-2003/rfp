import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import {
  createPerson,
  deletePerson,
  fetchPeople,
  updatePerson,
  type TeamPerson,
} from '@/lib/studio/settings-api'

const empty = { name: '', email: '', department: '', module: '' }

export function PeopleDirectoryPanel({
  focusUserId,
}: {
  focusUserId?: string | null
}) {
  const { getAccessToken, isAuthenticated, isLoading: authLoading } = useAuth()
  const { can } = useStudioSession()
  const canManage = can('people.manage')
  const [people, setPeople] = useState<TeamPerson[]>([])
  const [form, setForm] = useState(empty)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const token = getAccessToken()
    if (!token) {
      setPeople([])
      setLoadError('Sign in to load the people directory.')
      setLoading(false)
      return []
    }
    setLoading(true)
    setLoadError(null)
    try {
      const rows = await fetchPeople(token)
      setPeople(rows)
      return rows
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Could not load people'
      setLoadError(message)
      setPeople([])
      toast.error(message)
      return []
    } finally {
      setLoading(false)
    }
  }, [getAccessToken])

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) {
      setLoading(false)
      setLoadError('Sign in to load the people directory.')
      return
    }
    void load().then((rows) => {
      if (!focusUserId) return
      const match = rows.find((p) => p.userId === focusUserId)
      if (match) {
        setEditingId(match.id)
        setForm({
          name: match.name,
          email: match.email,
          department: match.department ?? '',
          module: match.module ?? '',
        })
      }
    })
  }, [authLoading, isAuthenticated, focusUserId, load])

  async function save() {
    if (!canManage) return
    try {
      if (editingId) {
        await updatePerson(getAccessToken(), editingId, form)
        toast.success('Person updated')
      } else {
        await createPerson(getAccessToken(), form)
        toast.success('Person added')
      }
      setForm(empty)
      setEditingId(null)
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-base font-semibold">People</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Module owners you can ask when an RFP needs clarification. Keep fields simple:
          name, email, department, module.
        </p>
        {canManage ? (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Input
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Input
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
            <Input
              placeholder="Department"
              value={form.department}
              onChange={(e) =>
                setForm((f) => ({ ...f, department: e.target.value }))
              }
            />
            <Input
              placeholder="Module (e.g. Security, Pricing)"
              value={form.module}
              onChange={(e) => setForm((f) => ({ ...f, module: e.target.value }))}
            />
            <div className="flex gap-2 sm:col-span-2">
              <Button type="button" onClick={() => void save()}>
                {editingId ? 'Update' : 'Add person'}
              </Button>
              {editingId ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingId(null)
                    setForm(empty)
                  }}
                >
                  Cancel
                </Button>
              ) : null}
              <Button
                type="button"
                variant="secondary"
                disabled={loading}
                onClick={() => void load()}
              >
                Refresh
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading}
              onClick={() => void load()}
            >
              Refresh
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Email</th>
              <th className="px-4 py-2 font-medium">Department</th>
              <th className="px-4 py-2 font-medium">Module</th>
              <th className="px-4 py-2 font-medium">Linked</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  Loading people…
                </td>
              </tr>
            ) : null}
            {!loading && loadError ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-destructive"
                >
                  {loadError}
                </td>
              </tr>
            ) : null}
            {!loading &&
              !loadError &&
              people.map((p) => (
                <tr key={p.id} className="border-b border-border/60">
                  <td className="px-4 py-2 font-medium">{p.name}</td>
                  <td className="px-4 py-2">{p.email}</td>
                  <td className="px-4 py-2">{p.department || '—'}</td>
                  <td className="px-4 py-2">{p.module || '—'}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">
                    {p.userId ? 'Yes' : 'No'}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {canManage ? (
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingId(p.id)
                            setForm({
                              name: p.name,
                              email: p.email,
                              department: p.department ?? '',
                              module: p.module ?? '',
                            })
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            void deletePerson(getAccessToken(), p.id)
                              .then(load)
                              .then(() => toast.success('Removed'))
                              .catch((e) =>
                                toast.error(
                                  e instanceof Error
                                    ? e.message
                                    : 'Delete failed',
                                ),
                              )
                          }
                        >
                          Delete
                        </Button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            {!loading && !loadError && !people.length ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No people yet. Add module owners so you can assign RFP
                  questions. If you just seeded, click Refresh.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  )
}
