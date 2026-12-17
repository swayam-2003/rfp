import type { WorkspaceRequirement } from '@/lib/workspace/rfp-types'

export function requirementNeedsInput(req: WorkspaceRequirement): boolean {
  if (req.compliance === 'Needs input') return true
  if (req.status === 'needs') return true
  return !(req.answer ?? '').trim()
}

export function canBulkApprove(req: WorkspaceRequirement): boolean {
  if (req.status === 'approved') return false
  if (requirementNeedsInput(req)) return false
  return Boolean((req.answer ?? '').trim())
}

export function findNextUnapprovedId(
  sorted: WorkspaceRequirement[],
  currentId: string,
): string | undefined {
  const index = sorted.findIndex((r) => r.id === currentId)
  if (index < 0) return undefined
  const after = sorted.slice(index + 1).find((r) => r.status !== 'approved')
  if (after) return after.id
  const before = sorted.slice(0, index).find((r) => r.status !== 'approved')
  return before?.id
}