export type ApproachPlan = {
  at?: number
  headline?: string
  themes?: string[]
  steps?: string[]
  watch?: string[]
  emphasis?: string
  vertical?: string
  approach?: string
}

export type AssessmentResult = {
  score?: number
  recommendation?: string
  factors?: Array<{ name: string; score: number; note: string } | string>
  risks?: string[]
  summary?: string
}

export type WorkspaceRfp = {
  id: string
  buyer?: string
  title?: string
  stage?: string
  dueDate?: string
  ownerId?: string
  kind?: string
  summary?: string
  tenderNo?: string
  segment?: string
  vertical?: string
  value?: string
  emd?: string
  issueDate?: string
  preBidDate?: string
  mode?: string
  contact?: string
  validity?: string
  complexity?: string
  approach?: string | ApproachPlan
  approachEmphasis?: string
  assessment?: AssessmentResult
  regretLetter?: string
  stats?: {
    total?: number
    approved?: number
    drafted?: number
    needs?: number
  }
  deal?: Record<string, string | undefined> & {
    sourceType?: string
    sourceName?: string
  }
  goDecision?: string
  goReason?: string
  emailsSent?: boolean
  outcome?: string
  reviewSignedAt?: number
  updatedAt?: number
}

export type KnowledgeSourceUsed = {
  id: string
  kind: 'library' | 'fact' | 'source'
  label: string
  snippet: string
  score?: number
}

export type WorkspaceRequirement = {
  id: string
  n?: number
  type?: string
  ref?: string
  section?: string
  sheet?: string
  mandatory?: boolean
  text?: string
  answer?: string
  status?: string
  compliance?: string
  confidence?: string
  source?: string
  sourcesUsed?: KnowledgeSourceUsed[]
  askId?: string
  deviationSignedOff?: boolean
}

export type RfpWorkspaceStep =
  | 'qualify'
  | 'answer'
  | 'review'
  | 'export'
  | 'emails'

export type SmeAsk = {
  id: string
  rfpId?: string
  reqId?: string
  ref?: string
  q?: string
  buyer?: string
  personId?: string
  due?: string
  note?: string
  status?: string
}
