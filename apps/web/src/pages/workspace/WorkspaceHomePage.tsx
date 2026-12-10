import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PipelineKanban } from '@/features/pipeline/PipelineKanban'
import { RfpIngestPanel } from '@/features/rfp-workspace/components/RfpIngestPanel'
import { useAuth } from '@/context/auth-context'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import {
  pipelineColumnForStage,
  suggestedNextActionForRfp,
  timeOfDayGreeting,
} from '@/lib/workspace/pipeline-stages'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'

function daysLeft(dueDate?: string): number | null {
  if (!dueDate) return null
  const due = new Date(dueDate)
  if (Number.isNaN(due.getTime())) return null
  return Math.ceil((due.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
}

export function WorkspaceHomePage() {
  const { user } = useAuth()
  const {
    data: rfps = [],
    isLoading,
    refetch: refetchRfps,
  } = useLiveDocumentCollection<WorkspaceRfp>('rfps')
  const firstName = user?.name?.split(' ')[0] ?? ''

  const active = rfps.filter((r) => pipelineColumnForStage(r.stage) !== 'Closed')
  const dueSoon = active.filter((r) => {
    const d = daysLeft(r.dueDate)
    return d !== null && d >= 0 && d <= 7
  }).length
  const submitted = rfps.filter((r) => r.stage === 'Submitted').length
  const closed = rfps.filter((r) => ['Won', 'Lost'].includes(r.stage ?? ''))
  const won = closed.filter((r) => r.stage === 'Won').length
  const winRate = closed.length ? `${Math.round((won / closed.length) * 100)}%` : '—'

  const myTasks = active
    .filter((r) => r.ownerId === user?.userId)
    .map((rfp) => ({ rfp, next: suggestedNextActionForRfp(rfp) }))
    .filter((row) => row.next)

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${timeOfDayGreeting()}${firstName ? `, ${firstName}` : ''}`}
        description="Drop an RFP to start. Draft every answer and focus only on what needs you."
      />

      <RfpIngestPanel />

      <StatsRow
        isLoading={isLoading}
        active={active.length}
        dueSoon={dueSoon}
        submitted={submitted}
        winRate={winRate}
        won={won}
        closed={closed.length}
      />

      {myTasks.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">My next steps</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {myTasks.slice(0, 6).map(({ rfp, next }) => (
              <Link
                key={rfp.id}
                to={`/rfps/${rfp.id}/workspace`}
                className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm hover:bg-muted/50"
              >
                <div>
                  <div className="font-medium">{next}</div>
                  <div className="text-muted-foreground">
                    {rfp.buyer ?? 'Buyer'} · {rfp.title ?? 'Untitled'}
                  </div>
                </div>
                {rfp.dueDate ? <Badge variant="outline">{rfp.dueDate}</Badge> : null}
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <PipelineSection
        rfps={rfps}
        onUpdated={() => {
          void refetchRfps()
        }}
      />
    </div>
  )
}

function StatsRow(props: {
  isLoading: boolean
  active: number
  dueSoon: number
  submitted: number
  winRate: string
  won: number
  closed: number
}) {
  if (props.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading pipeline…</p>
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Active RFPs" value={String(props.active)} />
      <StatCard label="Due in 7 days" value={String(props.dueSoon)} destructive />
      <StatCard label="Submitted" value={String(props.submitted)} />
      <StatCard label={`Win rate (${props.won}/${props.closed})`} value={props.winRate} />
    </div>
  )
}

function StatCard({
  label,
  value,
  destructive,
}: {
  label: string
  value: string
  destructive?: boolean
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className={`text-2xl font-semibold ${destructive ? 'text-destructive' : ''}`}>
          {value}
        </div>
        <div className="text-sm text-muted-foreground">{label}</div>
      </CardContent>
    </Card>
  )
}

function PipelineSection({
  rfps,
  onUpdated,
}: {
  rfps: WorkspaceRfp[]
  onUpdated: () => void
}) {
  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Pipeline</h2>
          <p className="text-xs text-muted-foreground">
            Drag cards between columns to update stage — same stages as classic studio.
          </p>
        </div>
        <Link to="/rfps" className="text-sm text-primary">
          See all as a list
        </Link>
      </div>
      <PipelineKanban rfps={rfps} onUpdated={onUpdated} className="mt-3" />
    </>
  )
}