import {
  BadRequestException,
  GoneException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AuthUser } from '../../../../common/types/auth-user';
import { RfpIngestService, type IngestParseResponse } from '../rfp-ingest.service';
import {
  INGEST_UPLOAD_MAX_FILE_BYTES,
  INGEST_UPLOAD_MAX_SESSION_BYTES,
  INGEST_UPLOAD_SESSION_TTL_MS,
} from './ingest-upload.constants';
import { IngestUploadSessionRepository } from './ingest-upload-session.repository';
import type { IngestUploadSession } from './ingest-upload.types';

@Injectable()
export class IngestUploadService {
  private readonly chunks = new Map<string, Buffer>();

  constructor(
    private readonly sessions: IngestUploadSessionRepository,
    private readonly ingest: RfpIngestService,
  ) {}

  async startSession(user: AuthUser, plans: Array<{
    fileName: string;
    totalChunks: number;
    mimeType?: string;
  }>) {
    await this.sessions.purgeExpired(Date.now());
    const id = randomUUID();
    const now = Date.now();
    const session: IngestUploadSession = {
      id,
      organizationId: user.organizationId,
      userId: user.userId,
      createdAt: now,
      expiresAt: now + INGEST_UPLOAD_SESSION_TTL_MS,
      status: 'active',
      totalBytes: 0,
      files: plans.map((p) => ({
        fileName: p.fileName,
        mimeType: p.mimeType ?? 'application/octet-stream',
        totalChunks: p.totalChunks,
        receivedChunks: new Set<number>(),
        sizeBytes: 0,
        status: 'pending',
      })),
    };
    await this.sessions.create(session);
    return {
      sessionId: id,
      expiresAt: session.expiresAt,
      files: session.files.map((f, index) => ({
        fileIndex: index,
        fileName: f.fileName,
        totalChunks: f.totalChunks,
      })),
    };
  }

  async uploadChunk(
    user: AuthUser,
    sessionId: string,
    fileIndex: number,
    chunkIndex: number,
    data: Buffer,
  ) {
    const session = await this.requireActiveSession(user, sessionId);
    const file = session.files[fileIndex];
    if (!file) throw new BadRequestException('Invalid fileIndex');
    if (chunkIndex < 0 || chunkIndex >= file.totalChunks) {
      throw new BadRequestException('Invalid chunkIndex');
    }
    if (file.status === 'assembled') return this.chunkProgress(file);

    const nextBytes = session.totalBytes + data.byteLength;
    if (nextBytes > INGEST_UPLOAD_MAX_SESSION_BYTES) {
      throw new PayloadTooLargeException('Upload session size limit exceeded');
    }

    this.chunks.set(this.chunkKey(user.organizationId, sessionId, fileIndex, chunkIndex), data);
    file.receivedChunks.add(chunkIndex);
    file.status = 'uploading';
    file.sizeBytes += data.byteLength;
    session.totalBytes = nextBytes;
    await this.sessions.save(session);
    return this.chunkProgress(file);
  }

  async completeFile(user: AuthUser, sessionId: string, fileIndex: number) {
    const session = await this.requireActiveSession(user, sessionId);
    const file = session.files[fileIndex];
    if (!file) throw new BadRequestException('Invalid fileIndex');

    const missing = [...Array(file.totalChunks).keys()].filter(
      (i) => !file.receivedChunks.has(i),
    );
    if (missing.length) {
      throw new BadRequestException(`Missing chunks: ${missing.join(', ')}`);
    }

    const parts: Buffer[] = [];
    for (let i = 0; i < file.totalChunks; i++) {
      const part = this.chunks.get(
        this.chunkKey(user.organizationId, sessionId, fileIndex, i),
      );
      if (!part) throw new BadRequestException(`Chunk ${i} not found`);
      parts.push(part);
    }
    const assembled = Buffer.concat(parts);
    if (assembled.byteLength > INGEST_UPLOAD_MAX_FILE_BYTES) {
      throw new PayloadTooLargeException('File size limit exceeded');
    }

    file.assembledBuffer = assembled;
    file.status = 'assembled';
    this.clearFileChunks(user.organizationId, sessionId, fileIndex, file.totalChunks);
    await this.sessions.save(session);
    return { fileIndex, sizeBytes: assembled.byteLength, status: file.status };
  }

  async parseSession(user: AuthUser, sessionId: string): Promise<IngestParseResponse> {
    const session = await this.requireActiveSession(user, sessionId);
    const pending = session.files.filter((f) => f.status !== 'assembled');
    if (pending.length) {
      throw new BadRequestException('Upload all files before parsing');
    }

    const parsed: IngestParseResponse[] = [];
    for (const file of session.files) {
      if (!file.assembledBuffer) {
        throw new BadRequestException(`File ${file.fileName} is not assembled`);
      }
      parsed.push(
        await this.ingest.parseFileBuffer(
          file.assembledBuffer,
          file.fileName,
          user,
          file.mimeType,
        ),
      );
    }

    const merged = this.ingest.mergeParseResults(parsed);
    await this.cancelSession(user, sessionId);
    return merged;
  }

  async cancelSession(user: AuthUser, sessionId: string): Promise<{ ok: true }> {
    const session = await this.sessions.findById(sessionId, user.organizationId);
    if (!session) return { ok: true };
    if (session.userId !== user.userId) {
      throw new NotFoundException('Upload session not found');
    }
    session.status = 'cancelled';
    for (let fi = 0; fi < session.files.length; fi++) {
      this.clearFileChunks(
        user.organizationId,
        sessionId,
        fi,
        session.files[fi]?.totalChunks ?? 0,
      );
    }
    this.chunks.delete(this.sessionPrefix(user.organizationId, sessionId));
    await this.sessions.delete(sessionId, user.organizationId);
    return { ok: true };
  }

  private async requireActiveSession(
    user: AuthUser,
    sessionId: string,
  ): Promise<IngestUploadSession> {
    const session = await this.sessions.findById(sessionId, user.organizationId);
    if (!session || session.userId !== user.userId) {
      throw new NotFoundException('Upload session not found');
    }
    if (session.status === 'cancelled') throw new GoneException('Upload cancelled');
    if (session.expiresAt <= Date.now()) {
      await this.cancelSession(user, sessionId);
      throw new GoneException('Upload session expired');
    }
    if (session.status !== 'active') {
      throw new BadRequestException('Upload session is not active');
    }
    return session;
  }

  private chunkProgress(file: IngestUploadSession['files'][0]) {
    return {
      received: file.receivedChunks.size,
      totalChunks: file.totalChunks,
      complete: file.receivedChunks.size >= file.totalChunks,
    };
  }

  private chunkKey(
    orgId: string,
    sessionId: string,
    fileIndex: number,
    chunkIndex: number,
  ): string {
    return `${orgId}:${sessionId}:${fileIndex}:${chunkIndex}`;
  }

  private sessionPrefix(orgId: string, sessionId: string): string {
    return `${orgId}:${sessionId}:`;
  }

  private clearFileChunks(
    orgId: string,
    sessionId: string,
    fileIndex: number,
    totalChunks: number,
  ): void {
    for (let i = 0; i < totalChunks; i++) {
      this.chunks.delete(this.chunkKey(orgId, sessionId, fileIndex, i));
    }
  }
}