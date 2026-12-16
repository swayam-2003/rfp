import {
  ingestJobLabel,
  ingestJobPercent,
  type IngestCreateJob,
  type PostCreateMode,
} from '@/features/rfp-workspace/lib/ingest-create-progress'

export function IngestCreateProgressBar({
  mode,
  job,
}: {
  mode: PostCreateMode
  job: IngestCreateJob
}) {
  const pct = ingestJobPercent(mode, job)
  return (
    <div className="space-y-2 rounded-md border border-border bg-muted/20 p-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-foreground">{ingestJobLabel(job)}</span>
        <span className="tabular-nums text-muted-foreground">{pct}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}