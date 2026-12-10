import { Injectable, NotFoundException } from '@nestjs/common';
import { KnowledgeLifecycle } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { AiService } from '../ai/ai.service';
import { VectorStore } from '../search/ports/vector.store';

@Injectable()
export class KnowledgeHubService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly vectors: VectorStore,
  ) {}

  list(organizationId: string) {
    return this.prisma.knowledgeEntry.findMany({
      where: { organizationId },
      include: { categories: { include: { category: true } } },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(organizationId: string, id: string) {
    const row = await this.prisma.knowledgeEntry.findFirst({
      where: { id, organizationId },
      include: { versions: true, variants: true, categories: true },
    });
    if (!row) {
      throw new NotFoundException('Knowledge entry not found');
    }
    return row;
  }

  create(
    organizationId: string,
    data: {
      title: string;
      answer: string;
      categoryIds?: string[];
      ownerId?: string;
    },
  ) {
    return this.prisma.knowledgeEntry.create({
      data: {
        organizationId,
        title: data.title,
        answer: data.answer,
        ownerId: data.ownerId,
        categories: data.categoryIds?.length
          ? {
              create: data.categoryIds.map((categoryId) => ({ categoryId })),
            }
          : undefined,
        versions: { create: { answer: data.answer, version: 1 } },
      },
    });
  }

  async update(
    organizationId: string,
    id: string,
    data: Partial<{ title: string; answer: string; lifecycle: KnowledgeLifecycle }>,
  ) {
    await this.get(organizationId, id);
    const entry = await this.prisma.knowledgeEntry.update({
      where: { id },
      data,
    });
    if (data.answer) {
      const latest = await this.prisma.knowledgeEntryVersion.findFirst({
        where: { entryId: id },
        orderBy: { version: 'desc' },
      });
      await this.prisma.knowledgeEntryVersion.create({
        data: {
          entryId: id,
          answer: data.answer,
          version: (latest?.version ?? 0) + 1,
        },
      });
    }
    return entry;
  }

  setCategories(organizationId: string, id: string, categoryIds: string[]) {
    return this.prisma.$transaction(async (tx) => {
      await this.get(organizationId, id);
      await tx.knowledgeEntryCategory.deleteMany({ where: { entryId: id } });
      if (categoryIds.length) {
        await tx.knowledgeEntryCategory.createMany({
          data: categoryIds.map((categoryId) => ({ entryId: id, categoryId })),
        });
      }
      return tx.knowledgeEntryCategory.findMany({ where: { entryId: id } });
    });
  }

  setVariant(
    organizationId: string,
    entryId: string,
    categoryId: string,
    answer: string,
  ) {
    return this.prisma.knowledgeEntryVariant.upsert({
      where: { entryId_categoryId: { entryId, categoryId } },
      create: { entryId, categoryId, answer },
      update: { answer },
    });
  }

  async approve(organizationId: string, id: string) {
    const entry = await this.update(organizationId, id, {
      lifecycle: KnowledgeLifecycle.APPROVED,
    });
    const [embedding] = await this.ai.embed([entry.answer]);
    const chunk = await this.prisma.documentChunk.create({
      data: { entryId: id, text: entry.answer },
    });
    await this.vectors.upsert(chunk.id, embedding);
    return entry;
  }
}