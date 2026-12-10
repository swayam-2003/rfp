export const QUEUE_PARSE = 'rfp-parse';
export const QUEUE_EXTRACT = 'rfp-extract';
export const QUEUE_DOCUMENT = 'document-ingest';

export const JobNames = {
  ParseRfp: 'parse-rfp',
  ExtractQuestions: 'extract-questions',
  IngestDocument: 'ingest-document',
} as const;