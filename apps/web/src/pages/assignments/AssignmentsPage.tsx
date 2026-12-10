import { PageHeader } from '@/components/layout/PageHeader'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const rows = [
  { task: 'Security controls narrative', assignee: 'A. Patel', due: 'Mar 12' },
  { task: 'Pricing volume', assignee: 'S. Nguyen', due: 'Mar 14' },
  { task: 'Staffing plan', assignee: 'M. Lee', due: 'Mar 16' },
]

export function AssignmentsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Assignments"
        description="Who owns each section and when it is due."
      />
      <div className="rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Task</TableHead>
              <TableHead>Assignee</TableHead>
              <TableHead>Due</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.task}>
                <TableCell>{row.task}</TableCell>
                <TableCell>{row.assignee}</TableCell>
                <TableCell>{row.due}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}