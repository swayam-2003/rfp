import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useAuth } from '@/context/auth-context'
import { listMyAuditEntries } from '@/features/rfp-workspace/api/rfp-workspace-api'

type AuditRow = {
  id: string
  at?: number
  action?: string
  kind?: string
  detail?: string
  path?: string
}

export function AuditPage() {
  const { getAccessToken, isAuthenticated } = useAuth()
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['workspace', 'audit', 'mine'],
    queryFn: async () => {
      const entries = await listMyAuditEntries(getAccessToken())
      return entries.map((row) => ({
        id: row.id,
        ...(row.data as Omit<AuditRow, 'id'>),
      })) as AuditRow[]
    },
    enabled: isAuthenticated,
  })

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit trail"
        description="Your recent workspace actions (admin viewers see broader trails in settings)."
      />
      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>When</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Detail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={3} className="text-muted-foreground">
                  Loading…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-muted-foreground">
                  No audit entries yet for your account.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-xs">
                    {row.at ? new Date(Number(row.at)).toLocaleString() : '—'}
                  </TableCell>
                  <TableCell>{String(row.action ?? row.kind ?? '—')}</TableCell>
                  <TableCell className="max-w-md truncate text-muted-foreground">
                    {String(row.detail ?? row.path ?? '')}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}