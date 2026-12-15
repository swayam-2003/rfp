import { Injectable } from '@nestjs/common';
import type { IngestUploadSession } from './ingest-upload.types';
import { IngestUploadSessionRepository } from './ingest-upload-session.repository';

@Injectable()
export class MemoryIngestUploadSessionRepository extends IngestUploadSessionRepository {
  private readonly sessions = new Map<string, IngestUploadSession>();

  async create(session: IngestUploadSession): Promise<void> {
    this.sessions.set(this.key(session.id, session.organizationId), session);
  }

  async findById(
    sessionId: string,
    organizationId: string,
  ): Promise<IngestUploadSession | null> {
    const row = this.sessions.get(this.key(sessionId, organizationId));
    return row ? this.clone(row) : null;
  }

  async save(session: IngestUploadSession): Promise<void> {
    this.sessions.set(this.key(session.id, session.organizationId), this.clone(session));
  }

  async delete(sessionId: string, organizationId: string): Promise<void> {
    this.sessions.delete(this.key(sessionId, organizationId));
  }

  async purgeExpired(now: number): Promise<void> {
    for (const [key, session] of this.sessions) {
      if (session.expiresAt <= now || session.status === 'cancelled') {
        this.sessions.delete(key);
      }
    }
  }

  private key(sessionId: string, organizationId: string): string {
    return `${organizationId}:${sessionId}`;
  }

  private clone(session: IngestUploadSession): IngestUploadSession {
    return {
      ...session,
      files: session.files.map((f) => ({
        ...f,
        receivedChunks: new Set(f.receivedChunks),
        assembledBuffer: f.assembledBuffer,
      })),
    };
  }
}