import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { DocumentStatus } from '@prisma/client';
import { QUEUE_DOCUMENT } from '../../../infra/queue/queue.constants';
import { PrismaService } from '../../../database/prisma.service';
import { FileStoragePort } from '../../../infra/storage/file-storage.port';
import { AiService } from '../../ai/ai.service';
import { VectorStore } from '../../search/ports/vector.store';

@Processor(QUEUE_DOCUMENT)
export class DocumentIngestProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: FileStoragePort,
    private readonly ai: AiService,
    private readonly vectors: VectorStore,
  ) {
    super();
  }

  async process(job: Job<{ documentId: string; organizationId: string }>) {
    const doc = await this.prisma.sourceDocument.findUniqueOrThrow({
      where: { id: job.data.documentId },
    });
    await this.prisma.sourceDocument.update({
      where: { id: doc.id },
      data: { status: DocumentStatus.PROCESSING },
    });
    const buf = await this.storage.get(doc.key);
    const text = buf.toString('utf8').slice(0, 12000);
    const chunks = text.match(/.{1,800}/g) ?? [text];
    const embeddings = await this.ai.embed(chunks);
    for (let i = 0; i < chunks.length; i++) {
      const chunk = await this.prisma.documentChunk.create({
        data: { documentId: doc.id, text: chunks[i] },
      });
      await this.vectors.upsert(chunk.id, embeddings[i]);
    }
    await this.prisma.sourceDocument.update({
      where: { id: doc.id },
      data: { status: DocumentStatus.READY },
    });
  }
}