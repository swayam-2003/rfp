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

export type CategoryRow = {
  id: string
  name: string
  slug: string
  description: string | null
  color: string | null
  isActive: boolean
  _count?: { rfps: number; entries: number }
}

type CategoryViewsProps = {
  rows: CategoryRow[]
  mode: ViewMode
}

export function CategoryViews({ rows, mode }: CategoryViewsProps) {
  if (mode === 'table') {
    return (
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">RFPs</TableHead>
              <TableHead className="text-right">Knowledge</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((cat) => (
              <TableRow key={cat.id}>
                <TableCell className="font-medium">{cat.name}</TableCell>
                <TableCell>
                  <Badge variant={cat.isActive ? 'default' : 'secondary'}>
                    {cat.isActive ? 'Active' : 'Archived'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {cat._count?.rfps ?? 0}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {cat._count?.entries ?? 0}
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
        {rows.map((cat) => (
          <li key={cat.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">{cat.name}</p>
              {cat.description ? (
                <p className="text-sm text-muted-foreground line-clamp-1">{cat.description}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Badge variant={cat.isActive ? 'default' : 'secondary'} className="shrink-0">
                {cat.isActive ? 'Active' : 'Archived'}
              </Badge>
              <span className="tabular-nums">
                {cat._count?.rfps ?? 0} RFPs · {cat._count?.entries ?? 0} tags
              </span>
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {rows.map((cat) => (
        <Card key={cat.id}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-lg">{cat.name}</CardTitle>
            <Badge variant={cat.isActive ? 'default' : 'secondary'}>
              {cat.isActive ? 'Active' : 'Archived'}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-muted-foreground">
            {cat.description && <p>{cat.description}</p>}
            <p>
              {cat._count?.rfps ?? 0} RFPs · {cat._count?.entries ?? 0} knowledge tags
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}