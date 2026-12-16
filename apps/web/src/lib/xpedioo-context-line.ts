import type { WorkspaceRequirement, WorkspaceRfp } from '@/lib/workspace/rfp-types'

const STEP_LABELS: Record<string, string> = {
  qualify: 'Qualify',
  answer: 'Answer',
  review: 'Review & sign-off',
  export: 'Export & submit',
  emails: 'Emails & outcome',
  home: 'Home',
  rfps: 'All RFPs',
  knowledge: 'Knowledge hub',
  assignments: 'Assignments',
  settings: 'Settings',
  leadership: 'Leadership',
  help: 'Help',
}

export function xpediOoContextLine(input: {
  screenKey: string
  pathname: string
  helpArticleTitle?: string | null
  rfp?: WorkspaceRfp | null
  selectedRequirement?: WorkspaceRequirement | null
}): string {
  if (input.pathname.startsWith('/help') && input.helpArticleTitle) {
    let line = `Help · ${input.helpArticleTitle}`
    return line
  }
  const workspaceMatch = input.pathname.match(/\/workspace\/(\w+)/)
  const stepId = workspaceMatch?.[1] ?? input.screenKey
  const step = STEP_LABELS[stepId] ?? stepId
  let line = `You're on: ${step}`
  if (input.rfp && input.pathname.includes('/workspace/')) {
    line += ` · ${input.rfp.buyer || input.rfp.title || ''}`
  }
  if (input.selectedRequirement && stepId === 'answer') {
    const ref = input.selectedRequirement.ref || `#${input.selectedRequirement.n ?? ''}`
    line += ` · ${ref}`
  }
  return line
}