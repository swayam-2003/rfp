import type { RfpWorkspaceStep } from './rfp-types'

const CLOSED_STAGES = new Set(['Won', 'Lost', 'No Go'])

/** Pipeline column stage for the workspace step the user is working in. */
export function pipelineStageForWorkspaceStep(step: RfpWorkspaceStep): string {
  switch (step) {
    case 'qualify':
      return 'Qualify'
    case 'answer':
      return 'Drafting'
    case 'review':
      return 'Review'
    case 'export':
      return 'Ready'
    case 'emails':
      return 'Submitted'
    default:
      return 'Qualify'
  }
}

export function canSyncStageFromWorkspace(currentStage?: string): boolean {
  if (!currentStage) return true
  return !CLOSED_STAGES.has(currentStage)
}