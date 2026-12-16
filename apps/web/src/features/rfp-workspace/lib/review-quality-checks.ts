import type { WorkspaceRequirement, WorkspaceRfp } from '@/lib/workspace/rfp-types'

export type ReviewFinding = {
  tone: 'error' | 'warn' | 'pass'
  message: string
  sampleRefs: string[]
}

const PLACEHOLDER_RE = /\b(TBD|XXX|TODO)\b|\[\s*\]/i
const QUARTER_YEAR_RE = /\b(Q[1-4]\s*['\/]?\s*\d{2,4}|\d{4})\b/

export function isDeviationCompliance(compliance?: string): boolean {
  const value = (compliance ?? '').toLowerCase()
  return (
    value.includes('partial') ||
    value.includes('custom') ||
    value.includes('third') ||
    value.includes('roadmap') ||
    value.includes('not compliant')
  )
}

function reqRef(r: WorkspaceRequirement): string {
  return r.ref || (r.n != null ? `#${r.n}` : r.id.slice(0, 8))
}

function sampleRefs(rows: WorkspaceRequirement[], limit = 8): string[] {
  return rows.slice(0, limit).map(reqRef)
}

function complianceMismatch(r: WorkspaceRequirement): boolean {
  const answer = (r.answer ?? '').toLowerCase()
  if (!answer.trim()) return false
  const compliance = (r.compliance ?? '').toLowerCase()
  const answerClaimsFull = /\b(fully compliant|full compliance)\b/.test(answer)
  const answerClaimsGap =
    /\b(partial|not fully|not compliant|limited support|workaround)\b/.test(answer)
  if (compliance.includes('fully') && answerClaimsGap) return true
  if (
    (compliance.includes('partial') || compliance.includes('not compliant')) &&
    answerClaimsFull
  ) {
    return true
  }
  return false
}

export type ReviewQualitySnapshot = {
  findings: ReviewFinding[]
  deviations: WorkspaceRequirement[]
  unsignedDeviationCount: number
  blockerCount: number
}

export function buildReviewQuality(
  _rfp: WorkspaceRfp,
  requirements: WorkspaceRequirement[],
): ReviewQualitySnapshot {
  const mandatoryMissing = requirements.filter((r) => r.mandatory && !(r.answer ?? '').trim())
  const placeholders = requirements.filter((r) =>
    PLACEHOLDER_RE.test((r.answer ?? '').trim()),
  )
  const mismatches = requirements.filter(complianceMismatch)
  const unapproved = requirements.filter(
    (r) => (r.answer ?? '').trim() && (r.status ?? '') !== 'approved',
  )
  const shortDeviation = requirements.filter(
    (r) =>
      isDeviationCompliance(r.compliance) && (r.answer ?? '').trim().length < 40,
  )
  const roadmapMissingQuarter = requirements.filter(
    (r) =>
      (r.compliance ?? '').toLowerCase().includes('roadmap') &&
      !QUARTER_YEAR_RE.test(r.answer ?? ''),
  )

  const deviations = requirements.filter((r) => isDeviationCompliance(r.compliance))
  const unsignedDeviationCount = deviations.filter((r) => !r.deviationSignedOff).length

  const findings: ReviewFinding[] = []

  if (mandatoryMissing.length) {
    findings.push({
      tone: 'error',
      message: `${mandatoryMissing.length} mandatory requirement${
        mandatoryMissing.length > 1 ? 's have' : ' has'
      } no answer`,
      sampleRefs: sampleRefs(mandatoryMissing),
    })
  }

  if (placeholders.length) {
    findings.push({
      tone: 'error',
      message: `${placeholders.length} answer${
        placeholders.length > 1 ? 's contain' : ' contains'
      } placeholder text (TBD / XXX / TODO / [])`,
      sampleRefs: sampleRefs(placeholders),
    })
  }

  if (mismatches.length) {
    findings.push({
      tone: 'warn',
      message: `${mismatches.length} answer${
        mismatches.length > 1 ? 's say' : ' says'
      } one thing and Compliance says another`,
      sampleRefs: sampleRefs(mismatches),
    })
  }

  if (unapproved.length) {
    findings.push({
      tone: 'warn',
      message: `${unapproved.length} answer${
        unapproved.length > 1 ? 's are' : ' is'
      } not approved yet`,
      sampleRefs: sampleRefs(unapproved),
    })
  }

  if (shortDeviation.length) {
    findings.push({
      tone: 'warn',
      message: `${shortDeviation.length} deviation${
        shortDeviation.length > 1 ? 's need' : ' needs'
      } a clearer explanation in the answer (≥40 characters)`,
      sampleRefs: sampleRefs(shortDeviation),
    })
  }

  if (roadmapMissingQuarter.length) {
    findings.push({
      tone: 'warn',
      message: `${roadmapMissingQuarter.length} roadmap promise${
        roadmapMissingQuarter.length > 1 ? 's have' : ' has'
      } no target quarter in the answer`,
      sampleRefs: sampleRefs(roadmapMissingQuarter),
    })
  }

  const hasPlaceholderErrors = placeholders.length > 0
  if (!hasPlaceholderErrors) {
    findings.push({ tone: 'pass', message: 'No placeholder text in answers', sampleRefs: [] })
  }

  const unexplained = deviations.filter((r) => (r.answer ?? '').trim().length < 40)
  if (deviations.length && !unexplained.length) {
    findings.push({
      tone: 'pass',
      message: 'Every deviation has an explanation in the answer',
      sampleRefs: [],
    })
  }

  const blockerCount = mandatoryMissing.length + placeholders.length

  return { findings, deviations, unsignedDeviationCount, blockerCount }
}