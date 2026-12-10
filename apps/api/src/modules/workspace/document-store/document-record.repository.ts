export type DocumentRecord = {
  id: string;
  data: Record<string, unknown>;
};

export abstract class DocumentRecordRepository {
  abstract listDocuments(
    organizationId: string,
    collectionPath: string,
  ): Promise<DocumentRecord[]>;

  abstract getDocument(
    organizationId: string,
    collectionPath: string,
    documentId: string,
  ): Promise<Record<string, unknown> | null>;

  abstract setDocument(
    organizationId: string,
    collectionPath: string,
    documentId: string,
    data: Record<string, unknown>,
    userId: string,
  ): Promise<void>;

  abstract patchDocument(
    organizationId: string,
    collectionPath: string,
    documentId: string,
    data: Record<string, unknown>,
    userId: string,
  ): Promise<void>;

  abstract deleteDocument(
    organizationId: string,
    collectionPath: string,
    documentId: string,
    userId: string,
  ): Promise<void>;
}