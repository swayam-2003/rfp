/**
 * Barrel re-export for all XpediOo Studio AI prompts.
 */

// Shared plumbing & helpers
export * from './shared-plumbing';
export * from './rating';

// 01 – Extract card
export {
  buildExtractCardPrompt,
  EXTRACT_CARD_SYSTEM,
  type ExtractCardInput,
} from './extract-card';

// 02 – Requirements from text
export {
  buildReqsFromTextPrompt,
  REQS_FROM_TEXT_SYSTEM,
} from './reqs-from-text';

// 03 – Assess (Go / No-Go)
export {
  buildAssessPrompt,
  ASSESS_SYSTEM,
  type AssessInput,
} from './assess';

// 04 – Decision / regret letter
export { buildRegretLetterPrompt, DECIDE_SYSTEM } from './decide';

// 05 – Vertical approach plan
export {
  buildGenApproachPrompt,
  GEN_APPROACH_SYSTEM,
  type GenApproachInput,
} from './gen-approach';

// 06 – Draft with AI (main answering engine)
export {
  buildDraftReqsPrompt,
  DRAFT_REQS_SYSTEM,
  type DraftReqsInput,
} from './draft-reqs';

// 07 – Quick rewrites
export {
  buildRewriteCurrentPrompt,
  REWRITE_CURRENT_SYSTEM,
} from './rewrite-current';

// 08 – Guided redraft
export {
  buildGuidedRedraftPrompt,
  GUIDED_REDRAFT_SYSTEM,
} from './guided-redraft';

// 09 – SME confirm write
export { buildSmeWritePrompt, SME_WRITE_SYSTEM } from './sme-write';

// 10 – Combine colleague inputs
export {
  buildCombineInputsPrompt,
  COMBINE_INPUTS_SYSTEM,
  type ColleagueReply,
} from './combine-inputs';

// 11 – Recommend owners (routing)
export {
  buildRecommendOwnersPrompt,
  RECOMMEND_OWNERS_SYSTEM,
  type TeamOrPerson,
} from './recommend-owners';

// 12 – Executive summary
export {
  buildExecSummaryPrompt,
  EXEC_SUMMARY_SYSTEM,
  type ExecSummaryInput,
} from './exec-summary';

// 13 – Stakeholder emails
export {
  buildGenEmailsPrompt,
  GEN_EMAILS_SYSTEM,
  type GenEmailsInput,
  type EmailTeam,
} from './gen-emails';

// 14 – Management summary narrative
export {
  buildOpenSummaryPrompt,
  OPEN_SUMMARY_SYSTEM,
  type OpenSummaryInput,
} from './open-summary';

// 15 – Product gaps grouped
export {
  buildGapsGroupPrompt,
  GAPS_GROUP_SYSTEM,
  type GapItem,
} from './gaps-group';

// 16 – Vertical playbook auto-fill
export { buildEditVertPrompt, EDIT_VERT_SYSTEM } from './edit-vert';

// 17 – RFP writer: generate questions
export {
  buildWriterGeneratePrompt,
  buildWriterSectionsPrompt,
  WRITER_GENERATE_SYSTEM,
  aiAsk,
  type WriterGenerateInput,
} from './writer-generate';

// 18 – Add modules
export {
  buildAmGeneratePrompt,
  AM_GENERATE_SYSTEM,
  type AmGenerateInput,
} from './am-generate';

// 19 – Import features
export {
  buildImpRunRewritePrompt,
  buildImpRunDedupePrompt,
  IMP_RUN_SYSTEM,
  type ImpRunRewriteInput,
} from './imp-run';

// 20 – Help assistant (tutor)
export {
  buildTutorAskSystemPrompt,
  buildTutorAskUserMessage,
  TUTOR_ASK_SYSTEM,
  GLOSSARY,
  type TutorContext,
} from './tutor-ask';

// ---------------------------------------------------------------------------
// Union type of all Studio AI feature IDs
// ---------------------------------------------------------------------------
export type StudioAiFeatureId =
  | 'extract-card'
  | 'reqs-from-text'
  | 'assess'
  | 'decide'
  | 'gen-approach'
  | 'draft-reqs'
  | 'rewrite-current'
  | 'guided-redraft'
  | 'sme-write'
  | 'combine-inputs'
  | 'recommend-owners'
  | 'exec-summary'
  | 'gen-emails'
  | 'open-summary'
  | 'gaps-group'
  | 'edit-vert'
  | 'writer-generate'
  | 'am-generate'
  | 'imp-run'
  | 'tutor-ask';
