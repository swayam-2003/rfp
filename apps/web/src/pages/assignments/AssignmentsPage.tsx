import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import type { SmeAsk } from '@/lib/workspace/rfp-types'

export function AssignmentsPage() {
  const { data: asks = [], isLoading } = useLiveDocumentCollection<SmeAsk>('asks')

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Assignments"
        description="SME asks and follow-ups across active RFPs."
      />
      <div className="rounded-lg border border-border bg-card" data-tour="assignments-table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>RFP</TableHead>
              <TableHead>Question</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Due</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  Loading…
                </TableCell>
              </TableRow>
            ) : asks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-muted-foreground">
                  No open assignments. Create asks from the Answer step when an SME is needed.
                </TableCell>
              </TableRow>
            ) : (
              asks.map((ask) => (
                <TableRow key={ask.id}>
                  <TableCell>
                    {ask.rfpId ? (
                      <Link className="text-primary" to={`/rfps/${ask.rfpId}/workspace/answer`}>
                        {ask.buyer ?? ask.rfpId}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{ask.ref}</span>{' '}
                    <span className="text-muted-foreground">{ask.q}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{ask.status ?? 'open'}</Badge>
                  </TableCell>
                  <TableCell>{ask.due ?? '—'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}