import type { ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AnswerPanel } from '@/features/rfp-workspace/components/AnswerPanel'
import { ComplianceExportPanel } from '@/features/rfp-workspace/components/ComplianceExportPanel'
import { OutcomeEmailsPanel } from '@/features/rfp-workspace/components/OutcomeEmailsPanel'
import { QualifyPanel } from '@/features/rfp-workspace/components/QualifyPanel'
import { ReviewSignoffPanel } from '@/features/rfp-workspace/components/ReviewSignoffPanel'
import { CircleHelp } from 'lucide-react'
import { helpArticleForWorkspaceStep } from '@/content/help'
import { Button } from '@/components/ui/button'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import type {
  RfpWorkspaceStep,
  WorkspaceRequirement,
  WorkspaceRfp,
} from '@/lib/workspace/rfp-types'

const STEPS: { id: RfpWorkspaceStep; label: string }[] = [
  { id: 'qualify', label: 'Qualify' },
  { id: 'answer', label: 'Answer' },
  { id: 'review', label: 'Review & sign-off' },
  { id: 'export', label: 'Export & submit' },
  { id: 'emails', label: 'Emails & outcome' },
]

export function RfpWorkspacePage() {
  const { id, step = 'qualify' } = useParams<{ id: string; step?: RfpWorkspaceStep }>()
  const { data: rfps = [], refetch: refetchRfps } = useLiveDocumentCollection<WorkspaceRfp>('rfps')
  const rfp = rfps.find((row) => row.id === id)
  const reqPath = id ? `rfps/${id}/reqs` : ''
  const { data: requirements = [], refetch: refetchReqs } =
    useLiveDocumentCollection<WorkspaceRequirement>(reqPath)

  if (!id) return <Navigate to="/" replace />
  if (!rfp) {
    return (
      <p className="text-sm text-muted-foreground">
        RFP not found.{' '}
        <Link className="text-primary" to="/rfps">
          Back to list
        </Link>
      </p>
    )
  }

  const activeStep = STEPS.some((s) => s.id === step) ? step : 'qualify'
  const stepGuide = helpArticleForWorkspaceStep(activeStep)
  const refreshAll = () => {
    void refetchRfps()
    void refetchReqs()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={rfp.title ?? 'RFP workspace'}
        description={`${rfp.buyer ?? 'Buyer'} · ${rfp.stage ?? 'Qualify'}`}
        actions={
          stepGuide ? (
            <Button type="button" variant="ghost" size="sm" className="gap-1.5" asChild>
              <Link to={`/help?doc=${stepGuide.id}`} title={stepGuide.title}>
                <CircleHelp className="h-4 w-4" aria-hidden />
                Step guide
              </Link>
            </Button>
          ) : null
        }
      />

      <Tabs value={activeStep} className="space-y-4">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1" data-tour="steps">
          {STEPS.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id} asChild>
              <Link to={`/rfps/${id}/workspace/${tab.id}`}>{tab.label}</Link>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="qualify">
          <WorkspaceCard title="Qualify">
            <QualifyPanel rfpId={id} rfp={rfp} onUpdated={refreshAll} />
          </WorkspaceCard>
        </TabsContent>

        <TabsContent value="answer">
          <WorkspaceCard title={`Answer (${requirements.length})`}>
            <AnswerPanel rfpId={id} requirements={requirements} onUpdated={refreshAll} />
          </WorkspaceCard>
        </TabsContent>

        <TabsContent value="review">
          <WorkspaceCard title="Review & sign-off">
            <ReviewSignoffPanel
              rfpId={id}
              rfp={rfp}
              requirements={requirements}
              onUpdated={refreshAll}
            />
          </WorkspaceCard>
        </TabsContent>

        <TabsContent value="export">
          <WorkspaceCard title="Export & submit">
            <ComplianceExportPanel rfpId={id} rfp={rfp} onUpdated={refreshAll} />
          </WorkspaceCard>
        </TabsContent>

        <TabsContent value="emails">
          <WorkspaceCard title="Emails & outcome">
            <OutcomeEmailsPanel rfpId={id} rfp={rfp} onUpdated={refreshAll} />
          </WorkspaceCard>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function WorkspaceCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}