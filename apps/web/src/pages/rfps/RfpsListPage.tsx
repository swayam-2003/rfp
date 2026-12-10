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
import { useApiQuery } from '@/hooks/use-api-query'
import { labelForStage } from '@/lib/pipeline-stages'

type RfpRow = {
  id: string
  title: string
  clientName: string
  stage: string
  categoryId: string
}

type PaginatedRfps = {
  items: RfpRow[]
  page: number
  pageSize: number
  total: number
}

export function RfpsListPage() {
  const { data, isLoading } = useApiQuery<PaginatedRfps>(['rfps'], '/rfps')

  const rfps = data?.items ?? []

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="RFPs"
        description="All active and archived requests."
        actions={
          <Button asChild>
            <Link to="/rfps/upload">Upload</Link>
          </Button>
        }
      />
      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ))}
            {!isLoading && rfps.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  No RFPs yet. Upload one to get started.
                </TableCell>
              </TableRow>
            )}
            {rfps.map((rfp) => (
              <TableRow key={rfp.id}>
                <TableCell className="font-medium">{rfp.title}</TableCell>
                <TableCell>{rfp.clientName}</TableCell>
                <TableCell>
                  <Badge variant="outline">{labelForStage(rfp.stage)}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="link" size="sm">
                    <Link to={`/rfps/${rfp.id}`}>Open</Link>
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