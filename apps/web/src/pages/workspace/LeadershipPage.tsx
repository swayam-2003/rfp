import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'

type SummaryDoc = { id: string; narrative?: string; headline?: string }

export function LeadershipPage() {
  const { data: rfps = [] } = useLiveDocumentCollection<WorkspaceRfp>('rfps')
  const { data: summaries = [] } = useLiveDocumentCollection<SummaryDoc>('summaries')
  const active = rfps.filter((r) => !['Won', 'Lost', 'No Go'].includes(r.stage ?? ''))

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leadership"
        description="Executive overview of active bids and narrative summaries."
      />
      <Card>
        <CardContent className="pt-6 text-sm text-muted-foreground">
          {active.length} active opportunities in your workspace.
        </CardContent>
      </Card>
      {summaries.map((summary) => (
        <Card key={summary.id}>
          <CardHeader>
            <CardTitle className="text-base">
              {summary.headline ?? `RFP ${summary.id}`}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {summary.narrative ?? 'No narrative yet.'}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}