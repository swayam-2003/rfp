import { Link } from 'react-router'
import { useLiveDocumentCollection } from '@/hooks/use-live-document-collection'
import type { WorkspaceRfp } from '@/lib/workspace/rfp-types'

export function RecentRfpsSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { data: rfps = [] } = useLiveDocumentCollection<WorkspaceRfp>('rfps')
  const recent = [...rfps]
    .sort((a, b) => (b.updatedAt as number | undefined ?? 0) - (a.updatedAt as number | undefined ?? 0))
    .slice(0, 5)

  if (!recent.length) return null

  return (
    <div className="mt-6 border-t border-border pt-4">
      <p className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Recent RFPs
      </p>
      <ul className="mt-2 space-y-1">
        {recent.map((rfp) => (
          <li key={rfp.id}>
            <Link
              to={`/rfps/${rfp.id}/workspace`}
              onClick={onNavigate}
              className="block truncate rounded-md px-3 py-1.5 text-sm hover:bg-muted/60"
            >
              {rfp.buyer ?? rfp.title ?? rfp.id}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}