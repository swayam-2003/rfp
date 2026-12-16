import { tourKeyFromPath } from '@/lib/screen-tour-routes'
import type { WorkspaceRequirement, WorkspaceRfp } from '@/lib/workspace/rfp-types'
import {
  helpArticleFromLocation,
  helpCatalogTitles,
} from '@/lib/xpedioo-help-context'

export function buildXpediOoAssistantContext(input: {
  pathname: string
  helpDocId?: string | null
  userName?: string
  rfp?: WorkspaceRfp | null
  requirements?: WorkspaceRequirement[]
  selectedRequirementId?: string
}): Record<string, unknown> {
  const tourKey = tourKeyFromPath(input.pathname)
  const workspaceMatch = input.pathname.match(/\/rfps\/([^/]+)\/workspace\/(\w+)/)
  const rfpId = workspaceMatch?.[1]
  const step = workspaceMatch?.[2]

  let screen = tourKey
  if (rfpId && step) {
    screen = `RFP workspace, step: ${step}`
  }

  const req =
    input.requirements?.find((r) => r.id === input.selectedRequirementId) ??
    input.requirements?.[0]

  const helpArticle = helpArticleFromLocation(input.pathname, input.helpDocId)

  return {
    screen,
    pathname: input.pathname,
    userName: input.userName,
    helpArticle: helpArticle
      ? {
          id: helpArticle.id,
          title: helpArticle.title,
          group: helpArticle.group,
          body: helpArticle.body.slice(0, 12_000),
        }
      : null,
    helpCatalog: helpCatalogTitles(),
    rfp: input.rfp
      ? {
          id: input.rfp.id,
          buyer: input.rfp.buyer,
          title: input.rfp.title,
          stage: input.rfp.stage,
          dueDate: input.rfp.dueDate,
          goDecision: input.rfp.goDecision,
          stats: input.rfp.stats,
        }
      : rfpId
        ? { id: rfpId }
        : null,
    selectedRequirement:
      req && step === 'answer'
        ? {
            ref: req.ref,
            text: (req.text ?? '').slice(0, 2000),
            answer: req.answer,
            compliance: req.compliance,
            status: req.status,
          }
        : null,
  }
}