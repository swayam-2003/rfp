import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ViewMode } from './ViewModeToggle'

export type DeadlineRow = {
  id: string
  title: string
  clientName: string
  dueDate: string | null
  stage: string
}

function formatDue(iso: string | null) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso))
}

type DeadlineViewsProps = {
  rows: DeadlineRow[]
  mode: ViewMode
}

export function DeadlineViews({ rows, mode }: DeadlineViewsProps) {
  if (!rows.length) {
    return (
      <p className="text-sm text-muted-foreground">No upcoming deadlines in active proposals.</p>
    )
  }

  if (mode === 'table') {
    return (
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Stage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <Link to={`/rfps/${row.id}`} className="font-medium hover:underline">
                    {row.title}
                  </Link>
                </TableCell>
                <TableCell>{row.clientName}</TableCell>
                <TableCell className="tabular-nums">{formatDue(row.dueDate)}</TableCell>
                <TableCell>
                  <Badge variant="outline">{row.stage}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  if (mode === 'list') {
    return (
      <ul className="divide-y rounded-lg border bg-card">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <Link to={`/rfps/${row.id}`} className="font-medium hover:underline">
              {row.title}
            </Link>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span>{row.clientName}</span>
              <span className="tabular-nums">Due {formatDue(row.dueDate)}</span>
              <Badge variant="outline">{row.stage}</Badge>
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {rows.map((row) => (
        <Card key={row.id}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              <Link to={`/rfps/${row.id}`} className="hover:underline">
                {row.title}
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>{row.clientName}</p>
            <div className="flex items-center justify-between">
              <span className="tabular-nums">Due {formatDue(row.dueDate)}</span>
              <Badge variant="outline">{row.stage}</Badge>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}