import { Link, useParams } from 'react-router'
import { Loader2 } from 'lucide-react'
import { useMemo } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { RfpPipelineTrack } from '@/components/pipeline/RfpPipelineTrack'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useApiMutation } from '@/hooks/use-api-mutation'
import { useApiQuery } from '@/hooks/use-api-query'
import {
  formatDueRelative,
  labelForStage,
  nextStages,
} from '@/lib/pipeline-stages'
import { getErrorMessage } from '@/lib/api-error'

type RfpDetail = {
  id: string
  title: string
  clientName: string
  stage: string
  categoryId: string
  dueDate: string | null
  estimatedValue: string | null
  parseStatus: string
  category?: { id: string; name: string }
}

type QuestionRow = {
  id: string
  status: string
  mandatory: boolean
}

type PaginatedQuestions = {
  items: QuestionRow[]
  total: number
}

export function RfpDetailPage() {
  const { id } = useParams<{ id: string }>()

  const {
    data: rfp,
    isLoading,
    isError,
    error,
    refetch,
  } = useApiQuery<RfpDetail>(['rfps', id], `/rfps/${id}`, { enabled: Boolean(id) })

  const { data: questionsPage } = useApiQuery<PaginatedQuestions>(
    ['rfps', id, 'questions'],
    `/rfps/${id}/questions?pageSize=200`,
    { enabled: Boolean(id) },
  )

  const transition = useApiMutation<RfpDetail, { stage: string }>(
    `/rfps/${id}/transition`,
    'POST',
    {
      invalidateKeys: [
        ['rfps', id],
        ['rfps'],
        ['pipeline', 'board'],
      ],
      onSuccess: () => {
        void refetch()
      },
    },
  )

  const compliance = useMemo(() => {
    const items = questionsPage?.items ?? []
    if (items.length === 0) return null
    const mandatory = items.filter((q) => q.mandatory)
    const pool = mandatory.length > 0 ? mandatory : items
    const approved = pool.filter((q) => q.status === 'APPROVED').length
    return Math.round((approved / pool.length) * 100)
  }, [questionsPage])

  if (!id) {
    return <p className="text-sm text-destructive">Missing RFP id.</p>
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton className="h-10 w-2/3 max-w-md" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (isError || !rfp) {
    return (
      <div className="mx-auto max-w-6xl">
        <p className="text-sm text-destructive">
          {getErrorMessage(error) ?? 'Could not load this RFP.'}
        </p>
        <Button asChild variant="secondary" className="mt-4">
          <Link to="/rfps">Back to list</Link>
        </Button>
      </div>
    )
  }

  const dueLabel = formatDueRelative(rfp.dueDate)
  const advances = nextStages(rfp.stage)

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={rfp.title}
        description="Overview, documents, and response progress."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/pipeline">Pipeline</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/rfps">Back to list</Link>
            </Button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge>{labelForStage(rfp.stage)}</Badge>
        {dueLabel ? <Badge variant="outline">{dueLabel}</Badge> : null}
        <Badge variant="secondary" className="font-normal">
          {rfp.clientName}
        </Badge>
      </div>

      <Card className="mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Pipeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <RfpPipelineTrack stage={rfp.stage} />
          {advances.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <span className="text-xs font-medium text-muted-foreground">Move to</span>
              {advances.map((target) => (
                <Button
                  key={target}
                  type="button"
                  size="sm"
                  variant={target === 'NO_GO' ? 'outline' : 'default'}
                  className="cursor-pointer"
                  disabled={transition.isPending}
                  onClick={() => transition.mutate({ stage: target })}
                >
                  {transition.isPending ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
                  ) : null}
                  {labelForStage(target)}
                </Button>
              ))}
            </div>
          ) : (
            <p className="border-t border-border pt-4 text-xs text-muted-foreground">
              This RFP is in a terminal stage. Open the{' '}
              <Link to="/pipeline" className="font-medium text-primary hover:underline">
                pipeline board
              </Link>{' '}
              to see how it compares with other opportunities.
            </p>
          )}
          {transition.isError ? (
            <p className="text-xs text-destructive">{getErrorMessage(transition.error)}</p>
          ) : null}
        </CardContent>
      </Card>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sections">Sections</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">Customer: </span>
                {rfp.clientName}
              </p>
              <p>
                <span className="font-medium text-foreground">Category: </span>
                {rfp.category?.name ?? rfp.categoryId}
              </p>
              <p>
                <span className="font-medium text-foreground">Parse status: </span>
                {rfp.parseStatus}
              </p>
              <Separator />
              {compliance !== null ? (
                <p>
                  <span className="font-medium text-foreground">Response progress: </span>
                  {compliance}% of tracked questions approved
                  {questionsPage?.total ? ` (${questionsPage.total} total)` : ''}.
                </p>
              ) : (
                <p>No questions extracted yet. Upload and ingestion will populate this workspace.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="sections">
          <Card>
            <CardContent className="py-6 text-sm text-muted-foreground">
              {questionsPage && questionsPage.total > 0
                ? `${questionsPage.total} questions linked to this RFP — open Assignments or Reviews to work them.`
                : 'Section breakdown will appear after document ingestion creates questions.'}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="team">
          <Card>
            <CardContent className="py-6 text-sm text-muted-foreground">
              Assign writers and reviewers from the{' '}
              <Link to="/assignments" className="font-medium text-primary hover:underline">
                Assignments
              </Link>{' '}
              workspace.
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}