const STAGE_LABELS: Record<string, string> = {
  INTAKE: 'Intake',
  GO_NO_GO: 'Go / no-go',
  DRAFTING: 'Drafting',
  REVIEW: 'Review',
  APPROVED: 'Approved',
  SUBMITTED: 'Submitted',
  WON: 'Won',
  LOST: 'Lost',
  NO_GO: 'No-go',
}

/** Primary horizontal track (left → right). */
export const PIPELINE_MAIN_STAGES = [
  'INTAKE',
  'GO_NO_GO',
  'DRAFTING',
  'REVIEW',
  'APPROVED',
  'SUBMITTED',
] as const

export type PipelineStageId = keyof typeof STAGE_LABELS

/** Keep in sync with `apps/api/src/modules/pipeline/pipeline.service.ts` (`ALLOWED`). */
export const STAGE_TRANSITIONS: Record<string, readonly string[]> = {
  INTAKE: ['GO_NO_GO', 'NO_GO'],
  GO_NO_GO: ['DRAFTING', 'NO_GO'],
  DRAFTING: ['REVIEW'],
  REVIEW: ['APPROVED', 'DRAFTING'],
  APPROVED: ['SUBMITTED'],
  SUBMITTED: ['WON', 'LOST'],
  WON: [],
  LOST: [],
  NO_GO: [],
}

export function labelForStage(stage: string) {
  return STAGE_LABELS[stage] ?? stage.replaceAll('_', ' ')
}

export function nextStages(stage: string) {
  return STAGE_TRANSITIONS[stage] ?? []
}

export function mainStageIndex(stage: string) {
  if (stage === 'NO_GO') return 1
  if (stage === 'WON' || stage === 'LOST') return PIPELINE_MAIN_STAGES.length - 1
  const idx = PIPELINE_MAIN_STAGES.indexOf(stage as (typeof PIPELINE_MAIN_STAGES)[number])
  return idx >= 0 ? idx : 0
}

export function formatDueRelative(iso: string | null | undefined) {
  if (!iso) return null
  const due = new Date(iso)
  if (Number.isNaN(due.getTime())) return null
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const end = new Date(due.getFullYear(), due.getMonth(), due.getDate())
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86_400_000)
  if (diffDays < 0) return `Overdue ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'}`
  if (diffDays === 0) return 'Due today'
  if (diffDays === 1) return 'Due tomorrow'
  return `Due in ${diffDays} days`
}