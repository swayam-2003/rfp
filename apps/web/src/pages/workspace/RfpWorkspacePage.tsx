import type { ReactNode } from 'react'
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AnswerPanel } from '@/features/rfp-workspace/components/AnswerPanel'
import { ComplianceExportPanel } from '@/features/rfp-workspace/components/ComplianceExportPanel'
import { OutcomeEmailsPanel } from '@/features/rfp-workspace/components/OutcomeEmailsPanel'
import { QualifyPanel } from '@/features/rfp-workspace/components/QualifyPanel'
import { ReviewSignoffPanel } from '@/features/rfp-workspace/components/ReviewSignoffPanel'
import { CircleHelp } from 'lucide-react'
import { downloadDebugJson } from '@/features/rfp-workspace/lib/ingest-debug-json'
import { helpArticleForWorkspaceStep } from '@/content/help'
import { toast } from '@/components/ui/toast'
import { useAuth } from '@/context/auth-context'
import { useStudioSession } from '@/context/studio-session-context'
import { ensureVerticalInHub } from '@/lib/workspace/ensure-vertical'
import { patchRfpHeader } from '@/features/rfp-workspace/api/rfp-workspace-api'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import {
  canSyncStageFromWorkspace,
  pipelineStageForWorkspaceStep,
} from '@/lib/workspace/workspace-step-stages'
import type {
  RfpWorkspaceStep,
  WorkspaceRequirement,
  WorkspaceRfp,
} from '@/lib/workspace/rfp-types'

const STEPS: { id: RfpWorkspaceStep; label: string }[] = [
  { id: 'qualify', label: '1 · Qualify' },
  { id: 'answer', label: '2 · Answer' },
  { id: 'review', label: '3 · Review & sign-off' },
  { id: 'export', label: '4 · Export & submit' },
  { id: 'emails', label: '5 · Emails & outcome' },
]

export function RfpWorkspacePage() {
  const { getAccessToken } = useAuth()
  const { can } = useStudioSession()
  const [savingPipeline, setSavingPipeline] = useState(false)
  const [searchParams] = useSearchParams()
  const { id, step = 'qualify' } = useParams<{
    id: string
    step?: RfpWorkspaceStep
  }>()
  const focusRequirementId = searchParams.get('req') ?? undefined
  const { data: rfps = [], refetch: refetchRfps } =
    useLiveDocumentCollection<WorkspaceRfp>('rfps')
  const rfp = rfps.find((row) => row.id === id)
  const reqPath = id ? `rfps/${id}/reqs` : ''
  const { data: requirements = [], refetch: refetchReqs } =
    useLiveDocumentCollection<WorkspaceRequirement>(reqPath)
  const { data: hubVerticals = [], refetch: refetchVerticals } =
    useLiveDocumentCollection<{ id: string; name?: string }>('verticals')

  const syncVerticalToHub = useCallback(async () => {
    if (!can('settings.manage')) return
    const name = String(rfp?.vertical ?? rfp?.segment ?? '').trim()
    if (!name) return
    const existing = hubVerticals
      .map((row) => row.name ?? '')
      .filter((n) => n.trim())
    const added = await ensureVerticalInHub(name, existing, getAccessToken())
    if (added) {
      toast.success(`“${name}” added to Settings → Verticals`)
      void refetchVerticals()
    }
  }, [can, getAccessToken, hubVerticals, rfp?.segment, rfp?.vertical, refetchVerticals])

  const activeStep: RfpWorkspaceStep = STEPS.some((s) => s.id === step)
    ? (step as RfpWorkspaceStep)
    : 'qualify'

  useEffect(() => {
    if (!rfp || activeStep === 'qualify') return
    void syncVerticalToHub()
  }, [activeStep, rfp, syncVerticalToHub])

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

  const stepGuide = helpArticleForWorkspaceStep(activeStep)
  const refreshAll = () => {
    void refetchRfps()
    void refetchReqs()
  }
  const approved = rfp.stats?.approved ?? 0
  const total = rfp.stats?.total ?? requirements.length
  const needs = rfp.stats?.needs ?? Math.max(0, total - approved)
  const pipelineStage = pipelineStageForWorkspaceStep(activeStep)

  async function saveToPipeline() {
    if (!rfp || !id) return
    setSavingPipeline(true)
    try {
      const stage = pipelineStageForWorkspaceStep(activeStep)
      if (!canSyncStageFromWorkspace(rfp.stage)) {
        toast.info('This RFP is closed — pipeline stage was not changed')
        refreshAll()
        return
      }
      await patchRfpHeader(id, { stage }, getAccessToken())
      await syncVerticalToHub()
      refreshAll()
      toast.success(`Saved · sits in ${stage} on the pipeline`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save')
    } finally {
      setSavingPipeline(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <PageHeader
            title={rfp.buyer || rfp.title || 'RFP workspace'}
            description={rfp.title && rfp.buyer ? rfp.title : (rfp.summary ?? '')}
            actions={
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={savingPipeline}
                  data-tour="workspace-save"
                  onClick={() => void saveToPipeline()}
                >
                  {savingPipeline ? 'Saving…' : 'Save'}
                </Button>
                <Button type="button" size="sm" variant="outline" asChild>
                  <Link to="/">Pipeline</Link>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    downloadDebugJson(`rfp-${id}-questions.json`, {
                      rfp,
                      requirements,
                    })
                  }
                >
                  Debug JSON
                </Button>
                {stepGuide ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="gap-1.5"
                    asChild
                  >
                    <Link to={`/help?doc=${stepGuide.id}`} title={stepGuide.title}>
                      <CircleHelp className="h-4 w-4" aria-hidden />
                      Step guide
                    </Link>
                  </Button>
                ) : null}
              </div>
            }
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {rfp.dueDate ? (
              <Badge variant="outline">Due {rfp.dueDate}</Badge>
            ) : null}
            {rfp.stage ? (
              <Badge variant="secondary">{rfp.stage}</Badge>
            ) : (
              <Badge variant="outline">{pipelineStage}</Badge>
            )}
            {rfp.goDecision ? (
              <Badge variant="outline">{rfp.goDecision}</Badge>
            ) : null}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-3 text-right">
          <div className="text-2xl font-semibold tabular-nums">
            {total ? Math.round((approved / total) * 100) : 0}%
          </div>
          <div className="text-xs text-muted-foreground">
            {approved}/{total} approved
            {needs ? ` · ${needs} need input` : ''}
          </div>
        </div>
      </div>

      <Tabs value={activeStep} className="space-y-4">
        <TabsList
          className="flex h-auto w-full flex-wrap justify-start gap-1"
          data-tour="steps"
        >
          {STEPS.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id} asChild>
              <Link to={`/rfps/${id}/workspace/${tab.id}`}>{tab.label}</Link>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="qualify" className="mt-0">
          <QualifyPanel rfpId={id} rfp={rfp} onUpdated={refreshAll} />
        </TabsContent>

        <TabsContent value="answer" className="mt-0">
          <WorkspaceSection title={`Answer · ${requirements.length} questions`}>
            <AnswerPanel
              rfpId={id}
              requirements={requirements}
              focusRequirementId={focusRequirementId}
              onUpdated={refreshAll}
            />
          </WorkspaceSection>
        </TabsContent>

        <TabsContent value="review" className="mt-0">
          <WorkspaceSection title="Review & sign-off">
            <ReviewSignoffPanel
              rfpId={id}
              rfp={rfp}
              requirements={requirements}
              onUpdated={refreshAll}
            />
          </WorkspaceSection>
        </TabsContent>

        <TabsContent value="export" className="mt-0">
          <WorkspaceSection title="Export & submit">
            <ComplianceExportPanel
              rfpId={id}
              rfp={rfp}
              onUpdated={refreshAll}
            />
          </WorkspaceSection>
        </TabsContent>

        <TabsContent value="emails" className="mt-0">
          <WorkspaceSection title="Emails & outcome">
            <OutcomeEmailsPanel rfpId={id} rfp={rfp} onUpdated={refreshAll} />
          </WorkspaceSection>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function WorkspaceSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}
