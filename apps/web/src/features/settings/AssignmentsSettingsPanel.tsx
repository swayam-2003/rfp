import { useEffect, useState } from 'react'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import { fetchAccessConfig, patchAccessConfig } from '@/lib/studio/settings-api'
import { cn } from '@/lib/utils'

export function AssignmentsSettingsPanel() {
  const { getAccessToken } = useAuth()
  const { isAdmin } = useStudioSession()
  const [teamMode, setTeamMode] = useState<'lead' | 'all'>('lead')

  useEffect(() => {
    void fetchAccessConfig(getAccessToken())
      .then((d) => setTeamMode(d.config.teamMode))
      .catch(() => {})
  }, [getAccessToken])

  async function save(mode: 'lead' | 'all') {
    if (!isAdmin) return
    setTeamMode(mode)
    try {
      await patchAccessConfig(getAccessToken(), { teamMode: mode })
      toast.success('Assignment setting saved')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    }
  }

  return (
    <div className="max-w-3xl rounded-lg border border-border bg-card p-6">
      <h3 className="text-base font-semibold">When a team is asked</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Applies when someone assigns questions to a team rather than a person.
      </p>
      <div className="mt-4 space-y-2">
        {(
          [
            [
              'lead',
              'Team lead only (recommended)',
              'The lead gets one message with all the questions and shares them inside the team.',
            ],
            [
              'all',
              'Everyone in the team',
              'Each member gets the questions. More people help, and you choose or combine their replies.',
            ],
          ] as const
        ).map(([value, label, desc]) => (
          <label
            key={value}
            className={cn(
              'flex cursor-pointer gap-3 rounded-lg border p-3',
              teamMode === value ? 'border-primary bg-primary/5' : 'border-border',
              !isAdmin && 'opacity-70',
            )}
          >
            <input
              type="radio"
              name="teamMode"
              className="mt-1"
              checked={teamMode === value}
              disabled={!isAdmin}
              onChange={() => void save(value)}
            />
            <div>
              <div className="text-sm font-medium">{label}</div>
              <div className="text-xs text-muted-foreground">{desc}</div>
            </div>
          </label>
        ))}
      </div>
    </div>
  )
}
