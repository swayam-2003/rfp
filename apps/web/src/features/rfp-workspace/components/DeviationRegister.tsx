import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { requirementPreviewLine } from '@/features/rfp-workspace/lib/format-requirement-text'
import type { WorkspaceRequirement } from '@/lib/workspace/rfp-types'

type DeviationRegisterProps = {
  rfpId: string
  rows: WorkspaceRequirement[]
  canSignOff: boolean
  onToggleSigned: (req: WorkspaceRequirement, signed: boolean) => void
}

export function DeviationRegister({
  rfpId,
  rows,
  canSignOff,
  onToggleSigned,
}: DeviationRegisterProps) {
  if (!rows.length) {
    return (
      <p className="text-sm text-muted-foreground">
        No partial / custom / roadmap deviations on this RFP.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-3 py-2 font-medium">Ref</th>
            <th className="px-3 py-2 font-medium">Requirement</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-3 py-2 font-medium">Signed off</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-border/60 last:border-0">
              <td className="whitespace-nowrap px-3 py-2 font-medium">
                <Link
                  className="text-primary hover:underline"
                  to={`/rfps/${rfpId}/workspace/answer?req=${row.id}`}
                >
                  {row.ref?.trim() || (row.n != null ? `Row ${row.n}` : row.id.slice(0, 8))}
                </Link>
              </td>
              <td className="max-w-md px-3 py-2 text-muted-foreground">
                <span className="line-clamp-2">
                  {requirementPreviewLine(row.text ?? '')}
                </span>
              </td>
              <td className="px-3 py-2">
                <Badge variant="outline">{row.compliance || '—'}</Badge>
              </td>
              <td className="px-3 py-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-border"
                  checked={Boolean(row.deviationSignedOff)}
                  disabled={!canSignOff}
                  onChange={(e) => onToggleSigned(row, e.target.checked)}
                  aria-label={`Sign off deviation ${row.ref || row.n}`}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}