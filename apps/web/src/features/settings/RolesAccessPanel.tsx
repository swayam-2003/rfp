import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import {
  STUDIO_PERMS,
  STUDIO_ROLES,
  isMatrixCellLocked,
  type StudioPermissionId,
  type StudioRoleId,
  type MgmtMode,
} from '@/lib/studio/permissions-catalog'
import {
  fetchAccessConfig,
  patchAccessConfig,
  searchOrgUsers,
  type AccessConfigPayload,
} from '@/lib/studio/settings-api'
import { cn } from '@/lib/utils'

export function RolesAccessPanel() {
  const { getAccessToken } = useAuth()
  const { isAdmin, refresh } = useStudioSession()
  const canEditAccess = isAdmin
  const [payload, setPayload] = useState<AccessConfigPayload | null>(null)
  const [profiles, setProfiles] = useState<
    Record<string, { name: string; email?: string }>
  >({})
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<Array<{ id: string; name: string; email: string }>>(
    [],
  )
  const [canEdit, setCanEdit] = useState(false)

  const load = useCallback(async () => {
    const data = await fetchAccessConfig(getAccessToken())
    setPayload(data)
    setCanEdit(Boolean(data.canEdit))
    const ids = Object.keys(data.config.members ?? {})
    if (ids.length) {
      const rows = await searchOrgUsers(getAccessToken(), '')
      const map: Record<string, { name: string; email?: string }> = {}
      for (const row of rows) map[row.id] = { name: row.name, email: row.email }
      setProfiles(map)
    }
  }, [getAccessToken])

  useEffect(() => {
    void load().catch(() => toast.error('Could not load roles'))
  }, [load])

  useEffect(() => {
    if (!query.trim() || !canEditAccess) {
      setHits([])
      return
    }
    const t = window.setTimeout(() => {
      void searchOrgUsers(getAccessToken(), query)
        .then(setHits)
        .catch(() => setHits([]))
    }, 200)
    return () => window.clearTimeout(t)
  }, [getAccessToken, canEditAccess, query])

  const config = payload?.config
  const editable = canEdit || canEditAccess
  const memberIds = useMemo(
    () => Object.keys(config?.members ?? {}),
    [config?.members],
  )

  async function savePatch(patch: Record<string, unknown>) {
    if (!editable) return
    try {
      const next = await patchAccessConfig(getAccessToken(), patch)
      setPayload(next)
      await refresh()
      toast.success('Access updated')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Update failed')
    }
  }

  if (!config) {
    return <p className="text-sm text-muted-foreground">Loading…</p>
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">People and their roles</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Adding someone here also adds them for assignments. The studio owner is
              always an Admin.
            </p>
          </div>
          {editable ? (
            <div className="relative min-w-[16rem]">
              <Input
                placeholder="Add a person: search your organisation"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {hits.length ? (
                <div className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded-md border border-border bg-card shadow">
                  {hits
                    .filter((h) => !config.members[h.id])
                    .slice(0, 6)
                    .map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        className="flex w-full px-3 py-2 text-left text-sm hover:bg-muted"
                        onClick={() => {
                          setProfiles((p) => ({
                            ...p,
                            [h.id]: { name: h.name, email: h.email },
                          }))
                          void savePatch({
                            members: { ...config.members, [h.id]: 'po' },
                          })
                          setQuery('')
                          setHits([])
                        }}
                      >
                        <span className="font-medium">{h.name}</span>
                        <span className="ml-2 text-muted-foreground">{h.email}</span>
                      </button>
                    ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Person</th>
                <th className="w-56 py-2 pr-3 font-medium">Role</th>
                <th className="w-16 py-2" />
              </tr>
            </thead>
            <tbody>
              {config.ownerUserId ? (
                <tr className="border-b border-border/70">
                  <td className="py-2 pr-3">
                    <div className="font-medium">Studio owner</div>
                    <div className="text-xs text-muted-foreground">
                      Cannot be changed
                    </div>
                  </td>
                  <td className="py-2">
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                      Admin
                    </span>
                  </td>
                  <td />
                </tr>
              ) : null}
              {memberIds.map((id) => (
                <tr key={id} className="border-b border-border/70">
                  <td className="py-2 pr-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div>
                        <div className="font-medium">
                          {profiles[id]?.name ?? id.slice(0, 8)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {profiles[id]?.email}
                        </div>
                      </div>
                      <Button type="button" size="sm" variant="ghost" asChild>
                        <Link
                          to={`/assignments?tab=people&userId=${encodeURIComponent(id)}`}
                        >
                          Contact details
                        </Link>
                      </Button>
                    </div>
                  </td>
                  <td className="py-2 pr-3">
                    <select
                      className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                      value={config.members[id]}
                      disabled={!editable || id === config.ownerUserId}
                      onChange={(e) =>
                        void savePatch({
                          members: {
                            ...config.members,
                            [id]: e.target.value as StudioRoleId,
                          },
                        })
                      }
                    >
                      {STUDIO_ROLES.filter((r) => r.id !== 'admin').map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2">
                    {editable && id !== config.ownerUserId ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void savePatch({
                            members: { ...config.members, [id]: null },
                          })
                        }
                      >
                        Remove
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2 pr-3">
                  <div className="font-medium">Everyone else with access</div>
                  <div className="text-xs text-muted-foreground">
                    Anyone signed in who isn&apos;t listed above
                  </div>
                </td>
                <td className="py-2">
                  <select
                    className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
                    value={config.defaultRole}
                    disabled={!editable}
                    onChange={(e) =>
                      void savePatch({
                        defaultRole: e.target.value as StudioRoleId,
                      })
                    }
                  >
                    {STUDIO_ROLES.filter((r) => r.id !== 'admin').map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-base font-semibold">Top management access</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Choose what Top management can do. This also filters the matrix below.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {(
            [
              [
                'read',
                'Read only',
                'See every RFP, executive summaries, pricing and product gaps. Cannot change anything.',
              ],
              [
                'edit',
                'Edit only',
                'Change answers and RFPs as ticked below, without summaries, pricing or product gaps.',
              ],
              [
                'both',
                'Read and edit',
                'Everything in Read, plus the editing ticked below.',
              ],
            ] as const
          ).map(([value, label, desc]) => (
            <label
              key={value}
              className={cn(
                'cursor-pointer rounded-lg border p-3 text-sm',
                config.mgmtMode === value
                  ? 'border-primary bg-primary/5'
                  : 'border-border',
                !editable && 'opacity-70',
              )}
            >
              <input
                type="radio"
                className="sr-only"
                name="mgmtMode"
                value={value}
                checked={config.mgmtMode === value}
                disabled={!isAdmin}
                onChange={() => void savePatch({ mgmtMode: value as MgmtMode })}
              />
              <div className="font-medium">{label}</div>
              <div className="mt-1 text-xs text-muted-foreground">{desc}</div>
            </label>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-base font-semibold">What each role can do</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {editable
            ? 'Tick or untick to change a role. Changes apply straight away for everyone.'
            : 'Only Admins can change this.'}{' '}
          Anyone can always reply to questions assigned to them.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[48rem] text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 pr-3 text-left font-medium">Permission</th>
                {STUDIO_ROLES.map((r) => (
                  <th key={r.id} className="px-2 py-2 text-center font-medium">
                    {r.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {STUDIO_PERMS.map((perm) => (
                <tr key={perm.id} className="border-b border-border/60">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium">{perm.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {perm.description}
                    </div>
                  </td>
                  {STUDIO_ROLES.map((role) => (
                    <td key={role.id} className="px-2 text-center">
                      <MatrixCell
                        role={role.id}
                        perm={perm.id}
                        checked={
                          role.id === 'admin'
                            ? true
                            : Boolean(
                                (config.matrix[role.id] ?? {})[
                                  perm.id as StudioPermissionId
                                ],
                              )
                        }
                        disabled={
                          !editable ||
                          role.id === 'admin' ||
                          role.id === 'viewer' ||
                          isMatrixCellLocked(role.id, perm.id)
                        }
                        onChange={(next) => {
                          const row = {
                            ...(config.matrix[role.id] ?? {}),
                            [perm.id]: next,
                          }
                          void savePatch({ matrix: { [role.id]: row } })
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Changing settings stays with Admins. Approving discounts above the limit is
          only for Sales and Admins. Sales never sees product gaps. For Top management,
          the access choice above also applies. Viewers can only look.
        </p>
      </div>
    </div>
  )
}

function MatrixCell({
  role,
  perm,
  checked,
  disabled,
  onChange,
}: {
  role: StudioRoleId
  perm: StudioPermissionId
  checked: boolean
  disabled: boolean
  onChange: (v: boolean) => void
}) {
  if (role === 'viewer') {
    return <span className="text-muted-foreground">—</span>
  }
  if (role === 'admin') {
    return <span className="text-emerald-600">✓</span>
  }
  return (
    <input
      type="checkbox"
      className="h-4 w-4 accent-foreground"
      checked={checked}
      disabled={disabled}
      aria-label={`${perm} for ${role}`}
      onChange={(e) => onChange(e.target.checked)}
    />
  )
}
