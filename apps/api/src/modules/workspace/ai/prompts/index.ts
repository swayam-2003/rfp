/**
 * Barrel re-export for all XpediOo Studio AI prompts.
 */

export * from './prompt-shared-plumbing';
export * from './rating';

export {
  RFP_DOCUMENT_EXTRACT_SYSTEM,
  LIBRARY_FROM_SOURCE_SYSTEM,
} from './document-extract.prompt';

export {
  buildExtractCardPrompt,
  EXTRACT_CARD_SYSTEM,
  type ExtractCardInput,
} from './extract-rfp-card.prompt';

export {
  RFP_INGEST_REQUIREMENTS_SYSTEM,
  RFP_DOCUMENT_INGEST_PREAMBLE,
  RFP_REQUIREMENT_TYPE_IDS,
} from './rfp-ingest-standards.prompt';

export {
  buildReqsFromTextPrompt,
  REQS_FROM_TEXT_SYSTEM,
} from './requirements-from-text.prompt';

export {
  buildAssessPrompt,
  ASSESS_SYSTEM,
  type AssessInput,
} from './assess';

export { buildRegretLetterPrompt, DECIDE_SYSTEM } from './decide';

export {
  buildGenApproachPrompt,
  GEN_APPROACH_SYSTEM,
  type GenApproachInput,
} from './generate-approach.prompt';

export {
  buildDraftReqsPrompt,
  DRAFT_REQS_SYSTEM,
  type DraftReqsInput,
} from './draft-requirements.prompt';

export {
  buildRewriteCurrentPrompt,
  REWRITE_CURRENT_SYSTEM,
} from './rewrite-current';

export {
  buildGuidedRedraftPrompt,
  GUIDED_REDRAFT_SYSTEM,
} from './guided-redraft';

export { buildSmeWritePrompt, SME_WRITE_SYSTEM } from './sme-write';

export {
  buildCombineInputsPrompt,
  COMBINE_INPUTS_SYSTEM,
  type ColleagueReply,
} from './combine-inputs';

export {
  buildRecommendOwnersPrompt,
  RECOMMEND_OWNERS_SYSTEM,
  type TeamOrPerson,
} from './recommend-owners';

export {
  buildExecSummaryPrompt,
  EXEC_SUMMARY_SYSTEM,
  type ExecSummaryInput,
} from './exec-summary';

export {
  buildGenEmailsPrompt,
  GEN_EMAILS_SYSTEM,
  type GenEmailsInput,
  type EmailTeam,
} from './generate-emails.prompt';

export {
  buildOpenSummaryPrompt,
  OPEN_SUMMARY_SYSTEM,
  type OpenSummaryInput,
} from './open-summary';

export {
  buildGapsGroupPrompt,
  GAPS_GROUP_SYSTEM,
  type GapItem,
} from './gaps-group';

export { buildEditVertPrompt, EDIT_VERT_SYSTEM } from './edit-vertical.prompt';

export {
  buildWriterGeneratePrompt,
  buildWriterSectionsPrompt,
  WRITER_GENERATE_SYSTEM,
  aiAsk,
  type WriterGenerateInput,
} from './writer-generate';

export {
  buildAmGeneratePrompt,
  AM_GENERATE_SYSTEM,
  type AmGenerateInput,
} from './account-manager-generate.prompt';

export {
  buildImpRunRewritePrompt,
  buildImpRunDedupePrompt,
  IMP_RUN_SYSTEM,
  type ImpRunRewriteInput,
} from './implementation-import.prompt';

export {
  buildTutorAskSystemPrompt,
  buildTutorAskUserMessage,
  TUTOR_ASK_SYSTEM,
  GLOSSARY,
  type TutorContext,
} from './tutor-ask';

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