import { useEffect, useState } from 'react'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import { fetchAccessConfig, patchAccessConfig } from '@/lib/studio/settings-api'
import { cn } from '@/lib/utils'

const OPTIONS = [180, 120, 90, 60, 45, 30, 14, 7]

export function CertificateAlertsPanel() {
  const { getAccessToken } = useAuth()
  const { isAdmin } = useStudioSession()
  const [days, setDays] = useState<number[]>([90, 30, 7])

  useEffect(() => {
    void fetchAccessConfig(getAccessToken())
      .then((d) => setDays(d.config.certDays?.length ? d.config.certDays : [90, 30, 7]))
      .catch(() => {})
  }, [getAccessToken])

  async function toggle(day: number) {
    if (!isAdmin) return
    const next = days.includes(day)
      ? days.filter((d) => d !== day)
      : [...days, day].sort((a, b) => b - a)
    setDays(next)
    try {
      await patchAccessConfig(getAccessToken(), { certDays: next })
      toast.success('Alert days updated')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed')
    }
  }

  return (
    <div className="max-w-3xl rounded-lg border border-border bg-card p-6">
      <h3 className="text-base font-semibold">Renewal alerts</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        The studio shows an alert on Home and in the Knowledge hub when a certificate is
        this close to expiry, and again at each later step.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {OPTIONS.map((d) => (
          <button
            key={d}
            type="button"
            disabled={!isAdmin}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium',
              days.includes(d)
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-muted/40',
            )}
            onClick={() => void toggle(d)}
          >
            {d} days before
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Currently alerting at{' '}
        {days
          .slice()
          .sort((a, b) => b - a)
          .join(', ')}{' '}
        days before expiry, and on expiry.
      </p>
    </div>
  )
}
