export const DOCUMENT_CHANGED_EVENT = 'workspace.document.changed';

export type DocumentChangedEvent = {
  organizationId: string;
  collectionPath: string;
  documentId: string;
  userId: string;
};