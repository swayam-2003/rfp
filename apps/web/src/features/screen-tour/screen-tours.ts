/** Tour copy aligned with Copy studio `TOURS` in askXpediOo.js */
export type ScreenTourStep = {
  selector: string
  text: string
}

export const SCREEN_TOURS: Record<string, ScreenTourStep[]> = {
  home: [
    {
      selector: '[data-tour="drop"]',
      text: 'Drop any RFP here: Excel, Word or PDF. You can also drop it anywhere on the screen.',
    },
    {
      selector: '#newBtn',
      text: 'Or start a new RFP from here at any time.',
    },
    {
      selector: '[data-tour="pipeline"]',
      text: 'Every RFP by stage. Red chips are due within 3 days.',
    },
    {
      selector: '#askBtn',
      text: 'Ask XpediOo answers any question about the RFP or the studio. For step-by-step guides, open Help in the sidebar.',
    },
  ],
  qualify: [
    {
      selector: '[data-tour="steps"]',
      text: 'Every RFP moves through these five steps. Click any step to jump to it.',
    },
    {
      selector: '[data-tour="gonogo"]',
      text: 'Get an AI score, then decide Go or No-Go with a reason.',
    },
  ],
  answer: [
    {
      selector: '[data-tour="draft"]',
      text: 'Draft every answer with AI in one click.',
    },
    {
      selector: '[data-tour="qlist"]',
      text: 'Filter to just the answers that need you.',
    },
    {
      selector: '[data-tour="editor"]',
      text: 'Check the answer and its source, then press Enter to approve and move on.',
    },
  ],
  review: [
    {
      selector: '[data-tour="steps"]',
      text: 'Fix red checks, sign off deviations and pricing, then mark ready.',
    },
    {
      selector: '[data-tour="review-signoff"]',
      text: 'Review progress and partial-compliance items, then sign off.',
    },
  ],
  export: [
    {
      selector: '[data-tour="steps"]',
      text: 'Download the files, tick the checklist and mark as submitted.',
    },
    {
      selector: '[data-tour="export-download"]',
      text: 'Download the Excel compliance matrix for the buyer.',
    },
  ],
  emails: [
    {
      selector: '[data-tour="steps"]',
      text: 'Draft all four stakeholder emails in one click, then record the outcome.',
    },
    {
      selector: '[data-tour="emails-outcome"]',
      text: 'Mark emails sent and record Won or Lost with your notes.',
    },
  ],
  knowledge: [
    {
      selector: '[data-tour="knowledge-tabs"]',
      text: 'Approved facts, answers and documents the AI answers from. Add your datasheets to improve drafts.',
    },
  ],
  rfps: [
    {
      selector: '[data-tour="rfp-list"]',
      text: 'Every RFP in one list. Open a workspace to continue the five steps.',
    },
  ],
  assignments: [
    {
      selector: '[data-tour="assignments-table"]',
      text: 'SME asks you created from the Answer step appear here with status and due dates.',
    },
  ],
}