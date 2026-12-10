export const Events = {
  RfpCreated: 'rfp.created',
  RfpParsed: 'rfp.parsed',
  QuestionNeedsOwner: 'question.needs-owner',
  AnswerApproved: 'answer.approved',
  RfpStageChanged: 'rfp.stage-changed',
  EntryApproved: 'knowledge.entry-approved',
} as const;

export type AppEvent = (typeof Events)[keyof typeof Events];