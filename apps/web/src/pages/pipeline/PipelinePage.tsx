import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useApiQuery } from '@/hooks/use-api-query'
import { formatDueRelative, labelForStage } from '@/lib/pipeline-stages'

type PipelineItem = {
  id: string
  title: string
  clientName: string
  categoryId: string
  dueDate: string | null
}

type PipelineColumn = {
  stage: string
  items: PipelineItem[]
}

type PipelineBoard = {
  columns: PipelineColumn[]
}

export function PipelinePage() {
  const { data, isLoading, isError } = useApiQuery<PipelineBoard>(
    ['pipeline', 'board'],
    '/pipeline',
  )

  return (
    <div className="mx-auto max-w-[var(--content-max-width)]">
      <PageHeader
        title="Pipeline"
        description="Opportunities by workflow stage — data from your workspace."
      />
      {isError && (
        <p className="mb-4 text-sm text-destructive">Could not load pipeline.</p>
      )}
      <div className="-mx-2 overflow-x-auto pb-2">
        <div className="flex min-w-min gap-3 px-2">
          {isLoading &&
            Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-64 w-56 shrink-0 rounded-lg" />
            ))}
          {data?.columns.map((column) => (
            <Card
              key={column.stage}
              className="flex w-56 shrink-0 flex-col sm:w-60"
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {labelForStage(column.stage)}
                </CardTitle>
                <Badge variant="secondary">{column.items.length}</Badge>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-2">
                {column.items.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No RFPs</p>
                ) : (
                  column.items.map((item) => (
                    <Link
                      key={item.id}
                      to={`/rfps/${item.id}`}
                      className="rounded-md border border-border bg-parchment px-3 py-2 text-sm transition-colors hover:border-primary/40 hover:bg-card"
                    >
                      <p className="font-medium leading-snug">{item.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.clientName}
                      </p>
                      {formatDueRelative(item.dueDate) ? (
                        <p className="mt-1 text-[length:var(--font-size-micro)] font-medium text-muted-foreground">
                          {formatDueRelative(item.dueDate)}
                        </p>
                      ) : null}
                    </Link>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}