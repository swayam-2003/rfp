export type IngestUploadFileStatus =
  | 'pending'
  | 'uploading'
  | 'assembled'
  | 'failed';

export type IngestUploadSessionStatus =
  | 'active'
  | 'parsed'
  | 'cancelled';

export type IngestUploadFileSlot = {
  fileName: string;
  mimeType: string;
  totalChunks: number;
  receivedChunks: Set<number>;
  sizeBytes: number;
  status: IngestUploadFileStatus;
  assembledBuffer?: Buffer;
};

export type IngestUploadSession = {
  id: string;
  organizationId: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
  status: IngestUploadSessionStatus;
  files: IngestUploadFileSlot[];
  totalBytes: number;
};