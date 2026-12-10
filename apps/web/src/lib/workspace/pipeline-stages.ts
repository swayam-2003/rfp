import type { WorkspaceRfp } from './rfp-types'

export const RFP_PIPELINE_COLUMNS = [
  'Qualify',
  'Drafting',
  'Review',
  'Ready',
  'Submitted',
  'Closed',
] as const

export type PipelineColumn = (typeof RFP_PIPELINE_COLUMNS)[number]

export const CLOSED_RFP_STAGES = ['Won', 'Lost', 'No Go'] as const
export type ClosedRfpStage = (typeof CLOSED_RFP_STAGES)[number]

/** Maps a kanban column to the `stage` field stored on the RFP. */
export function stageForPipelineColumn(
  column: PipelineColumn,
  closedOutcome?: ClosedRfpStage,
): string | null {
  switch (column) {
    case 'Qualify':
    case 'Drafting':
    case 'Review':
    case 'Ready':
    case 'Submitted':
      return column
    case 'Closed':
      return closedOutcome ?? null
    default:
      return null
  }
}

export function pipelineColumnForStage(
  stage?: string,
): (typeof RFP_PIPELINE_COLUMNS)[number] {
  switch (stage) {
    case 'Won':
    case 'Lost':
    case 'No Go':
      return 'Closed'
    case 'Submitted':
      return 'Submitted'
    case 'Ready':
      return 'Ready'
    case 'Review':
      return 'Review'
    case 'Drafting':
      return 'Drafting'
    default:
      return 'Qualify'
  }
}

export function timeOfDayGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function suggestedNextActionForRfp(rfp: WorkspaceRfp): string {
  const stats = rfp.stats ?? {}
  switch (rfp.stage) {
    case 'Qualify':
      return rfp.goDecision ? 'Start drafting answers' : 'Decide Go / No-Go'
    case 'Drafting':
      if (!stats.drafted) return 'Draft answers with AI'
      if (stats.needs) {
        return `Resolve ${stats.needs} answer${stats.needs > 1 ? 's' : ''} that need input`
      }
      return `Approve ${Math.max(0, (stats.total ?? 0) - (stats.approved ?? 0))} drafted answers`
    case 'Review':
      return 'Sign off deviations and pricing'
    case 'Ready':
      return 'Export the bid pack and submit'
    case 'Submitted':
      return rfp.emailsSent ? 'Record the outcome' : 'Send the stakeholder emails'
    default:
      return ''
  }
}