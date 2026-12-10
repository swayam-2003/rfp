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

export type DashboardCategoryRow = {
  id: string
  name: string
  _count?: { rfps: number }
}

type DashboardCategoryViewsProps = {
  rows: DashboardCategoryRow[]
  mode: ViewMode
}

export function DashboardCategoryViews({ rows, mode }: DashboardCategoryViewsProps) {
  if (!rows.length) {
    return <p className="text-sm text-muted-foreground">No active categories yet.</p>
  }

  if (mode === 'table') {
    return (
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Open RFPs</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {row._count?.rfps ?? 0}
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
          <li
            key={row.id}
            className="flex items-center justify-between px-4 py-3 text-sm"
          >
            <span className="font-medium">{row.name}</span>
            <Badge variant="secondary" className="tabular-nums">
              {row._count?.rfps ?? 0} RFPs
            </Badge>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((row) => (
        <Card key={row.id}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{row.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {row._count?.rfps ?? 0}
              <span className="ml-2 text-sm font-normal text-muted-foreground">RFPs</span>
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}