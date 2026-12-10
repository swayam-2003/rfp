import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PipelineKanban } from '@/features/pipeline/PipelineKanban'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'

export function RfpsListPage() {
  const {
    data: rfps = [],
    isLoading,
    refetch: refetchRfps,
  } = useLiveDocumentCollection<WorkspaceRfp>('rfps')

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="All RFPs"
        description="All opportunities in your RFP workspace."
        actions={
          <Button asChild>
            <Link to="/">New RFP</Link>
          </Button>
        }
      />
      {!isLoading && rfps.length === 0 ? (
        <PipelineKanban rfps={rfps} onUpdated={() => void refetchRfps()} className="mb-6" />
      ) : null}

      <div className="rounded-lg border border-border bg-card" data-tour="rfp-list">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Buyer</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead className="text-right">Open</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!isLoading && rfps.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  No RFPs yet. Use Home to drop a file or try the sample.
                </TableCell>
              </TableRow>
            )}
            {rfps.map((rfp) => (
              <TableRow key={rfp.id}>
                <TableCell className="font-medium">{rfp.title ?? 'Untitled'}</TableCell>
                <TableCell>{rfp.buyer ?? '—'}</TableCell>
                <TableCell>
                  <Badge variant="outline">{rfp.stage ?? 'Qualify'}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/rfps/${rfp.id}/workspace`}>Workspace</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}