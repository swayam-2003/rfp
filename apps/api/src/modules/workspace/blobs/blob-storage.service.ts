import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../../database/prisma.service';
import { FileStoragePort } from '../../../infra/storage/file-storage.port';
import type { AuthUser } from '../../../common/types/auth-user';

@Injectable()
export class BlobStorageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
  ) {}

  async saveUploadedBlob(user: AuthUser, buffer: Buffer, mimeType?: string) {
    const id = randomUUID();
    const storageKey = `workspace-blobs/${user.organizationId}/${id}`;
    await this.storage.put(storageKey, buffer, mimeType ?? 'application/octet-stream');
    await this.prisma.workspaceBlob.create({
      data: {
        id,
        organizationId: user.organizationId,
        storageKey,
        mimeType,
        sizeBytes: buffer.byteLength,
        createdByUserId: user.userId,
      },
    });
    return { id };
  }

  async readBlob(user: AuthUser, id: string) {
    const row = await this.prisma.workspaceBlob.findFirst({
      where: { id, organizationId: user.organizationId },
    });
    if (!row) throw new NotFoundException('Blob not found');
    const body = await this.storage.get(row.storageKey);
    return { body, mimeType: row.mimeType ?? 'application/octet-stream' };
  }
}