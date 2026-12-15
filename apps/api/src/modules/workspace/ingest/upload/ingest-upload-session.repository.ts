import type { IngestUploadSession } from './ingest-upload.types';

export abstract class IngestUploadSessionRepository {
  abstract create(session: IngestUploadSession): Promise<void>;

  abstract findById(
    sessionId: string,
    organizationId: string,
  ): Promise<IngestUploadSession | null>;

  abstract save(session: IngestUploadSession): Promise<void>;

  abstract delete(sessionId: string, organizationId: string): Promise<void>;

  abstract purgeExpired(now: number): Promise<void>;
}