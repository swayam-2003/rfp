import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { FileStoragePort } from '../../infra/storage/file-storage.port';
import { ObjectPathBuilder } from '../../infra/storage/object-path.builder';
import { DocumentStatus } from '@prisma/client';
import { JobNames, QUEUE_DOCUMENT } from '../../infra/queue/queue.constants';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
    private readonly objectPaths: ObjectPathBuilder,
    @InjectQueue(QUEUE_DOCUMENT) private readonly queue: Queue,
  ) {}

  list(organizationId: string) {
    return this.prisma.sourceDocument.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(organizationId: string, id: string) {
    const doc = await this.prisma.sourceDocument.findFirst({
      where: { id, organizationId },
    });
    if (!doc) {
      throw new NotFoundException('Document not found');
    }
    return doc;
  }

  async upload(
    organizationId: string,
    file: Express.Multer.File | undefined,
    categoryIds?: string[],
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('A file is required');
    }
    const key = this.objectPaths.build({
      organizationId,
      entity: 'documents',
      entityId: 'uploads',
      fileName: file.originalname,
    });
    await this.storage.put(key, file.buffer, file.mimetype);
    const doc = await this.prisma.sourceDocument.create({
      data: {
        organizationId,
        title: file.originalname,
        key,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        categories: categoryIds?.length
          ? { create: categoryIds.map((categoryId) => ({ categoryId })) }
          : undefined,
      },
    });
    await this.queue.add(JobNames.IngestDocument, {
      documentId: doc.id,
      organizationId,
    });
    return doc;
  }

  async remove(organizationId: string, id: string) {
    const doc = await this.get(organizationId, id);
    await this.storage.remove(doc.key);
    await this.prisma.sourceDocument.delete({ where: { id } });
    return { ok: true };
  }

  async updateTitle(organizationId: string, id: string, title: string) {
    const trimmed = title.trim();
    if (!trimmed) {
      throw new BadRequestException('Title is required');
    }
    await this.get(organizationId, id);
    return this.prisma.sourceDocument.update({
      where: { id },
      data: { title: trimmed },
    });
  }

  async replaceFile(
    organizationId: string,
    id: string,
    file: Express.Multer.File | undefined,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('A file is required');
    }
    const doc = await this.get(organizationId, id);
    await this.storage.put(doc.key, file.buffer, file.mimetype);
    const updated = await this.prisma.sourceDocument.update({
      where: { id },
      data: {
        mimeType: file.mimetype,
        sizeBytes: file.size,
        title: file.originalname,
        status: DocumentStatus.PENDING,
      },
    });
    await this.queue.add(JobNames.IngestDocument, {
      documentId: updated.id,
      organizationId,
    });
    return updated;
  }

  async readBuffer(organizationId: string, id: string) {
    const doc = await this.get(organizationId, id);
    const buffer = await this.storage.get(doc.key);
    return { doc, buffer };
  }
}