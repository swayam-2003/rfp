/** Guided tour steps — selectors must exist in the live UI (`data-tour` or stable ids). */
export type ScreenTourStep = {
  selector: string
  text: string
}

export const SCREEN_TOURS: Record<string, ScreenTourStep[]> = {
  home: [
    {
      selector: '[data-tour="drop"]',
      text: 'Drop one or more RFP files here (Excel, Word, PDF). Large annexures upload in chunks.',
    },
    {
      selector: '[data-tour="pipeline"]',
      text: 'Pipeline by stage. Drag a card between columns to update its stage.',
    },
    {
      selector: '#newBtn, [data-tour="header-new-rfp"]',
      text: 'Or start from + New RFP in the header (scrolls to upload on Home).',
    },
    {
      selector: '#askBtn',
      text: 'Ask XpediOo about the open RFP or what to do next.',
    },
  ],
  qualify: [
    {
      selector: '[data-tour="steps"]',
      text: 'Five workspace steps. Click a step to jump — use Save to place the RFP on the pipeline column for this step.',
    },
    {
      selector: '[data-tour="qualify-vertical"]',
      text: 'Vertical comes from AI when you upload. Change the dropdown if the industry is wrong.',
    },
    {
      selector: '[data-tour="rfp-card"]',
      text: 'RFP card: buyer, dates (YYYY-MM-DD), EMD, submission mode — edit anything; changes save on blur.',
    },
    {
      selector: '[data-tour="deal-context"]',
      text: 'Deal context from sales: who sent it, competitors, partner, relationship, budget.',
    },
    {
      selector: '[data-tour="gonogo"]',
      text: 'Assess this RFP for an AI fit score, then Go, Go with partner, or No-Go with a reason.',
    },
  ],
  answer: [
    {
      selector: '[data-tour="qlist"]',
      text: 'Requirement list — search and select a question.',
    },
    {
      selector: '[data-tour="draft"]',
      text: 'Answer with AI drafts from Knowledge hub and approved facts. No knowledge → left empty (Needs input).',
    },
    {
      selector: '[data-tour="editor"]',
      text: 'Review the answer, compliance, and Knowledge used hover — then Save draft or Approve.',
    },
  ],
  review: [
    {
      selector: '[data-tour="steps"]',
      text: 'When checks are green, use Review & sign-off, then Save to move the card to Review on the pipeline.',
    },
    {
      selector: '[data-tour="review-signoff"]',
      text: 'Readiness checks, deviations, and sign-off before export.',
    },
  ],
  export: [
    {
      selector: '[data-tour="steps"]',
      text: 'Export when answers are ready.',
    },
    {
      selector: '[data-tour="export-download"]',
      text: 'Download the compliance matrix Excel for the buyer.',
    },
  ],
  emails: [
    {
      selector: '[data-tour="steps"]',
      text: 'After submit, draft stakeholder emails and record the outcome.',
    },
    {
      selector: '[data-tour="emails-outcome"]',
      text: 'Generate emails with AI and mark Won / Lost when you know the result.',
    },
  ],
  knowledge: [
    {
      selector: '[data-tour="knowledge-tabs"]',
      text: 'Knowledge hub: facts, answer library, and source documents the AI may cite when drafting.',
    },
  ],
  rfps: [
    {
      selector: '[data-tour="rfp-list"]',
      text: 'All RFPs — open a workspace to continue Qualify → Answer → Review → Export → Emails.',
    },
  ],
  assignments: [
    {
      selector: '[data-tour="assignments-table"]',
      text: 'SME asks created from the Answer step (Ask a module owner) show up here.',
    },
  ],
}

export const SCREEN_TOUR_KEYS = new Set(Object.keys(SCREEN_TOURS))

export function isKnownScreenTour(key: string): boolean {
  return SCREEN_TOUR_KEYS.has(key) && (SCREEN_TOURS[key]?.length ?? 0) > 0
}