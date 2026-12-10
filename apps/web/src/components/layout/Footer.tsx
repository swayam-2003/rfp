import { useQuery } from '@tanstack/react-query'
import { Circle, Info } from 'lucide-react'
import { Link } from 'react-router'
import { API_BASE_URL } from '@/lib/api-config'
import { getErrorMessage } from '@/lib/api-error'
import { cn } from '@/lib/utils'

type HealthResponse = {
  status: string
  database: string
  storage: string
  storageProvider: string
}

export function Footer() {
  const year = new Date().getFullYear()

  const { data: health, isError, error } = useQuery({
    queryKey: ['health', 'footer'],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/health`)
      if (!res.ok) throw new Error(`Health check failed (${res.status})`)
      return (await res.json()) as HealthResponse
    },
    staleTime: 60_000,
    retry: 1,
  })

  const allUp =
    health?.status === 'ok' &&
    health.database === 'up' &&
    health.storage === 'up'

  return (
    <footer className="shrink-0 border-t border-border bg-card/90 px-4 py-3 backdrop-blur-sm md:px-8">
      <div className="mx-auto flex max-w-[var(--content-max-width)] flex-col gap-2 text-xs font-medium text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <span>© {year} Xpedioo</span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2 py-0.5"
            title={
              isError
                ? getErrorMessage(error)
                : health
                  ? `DB: ${health.database} · Storage (${health.storageProvider}): ${health.storage}`
                  : 'Checking system health…'
            }
          >
            <Circle
              className={cn(
                'h-2 w-2 fill-current',
                isError
                  ? 'text-destructive'
                  : allUp
                    ? 'text-emerald-500'
                    : 'text-amber-500',
              )}
              aria-hidden
            />
            <span>{isError ? 'System status unknown' : allUp ? 'All systems operational' : 'Partial outage'}</span>
            <Info className="h-3 w-3 opacity-60" aria-hidden />
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/settings" className="cursor-pointer text-foreground/80 hover:text-primary">
            Settings
          </Link>
          <Link to="/settings/ai" className="cursor-pointer text-foreground/80 hover:text-primary">
            AI keys
          </Link>
          <span className="font-semibold text-foreground">RFP Studio</span>
        </div>
      </div>
    </footer>
  )
}