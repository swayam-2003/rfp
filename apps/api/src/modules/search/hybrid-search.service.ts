import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { AiService } from '../ai/ai.service';
import { VectorStore } from './ports/vector.store';

export interface SearchParams {
  organizationId: string;
  query: string;
  categoryId?: string;
  domainId?: string;
  limit?: number;
}

@Injectable()
export class HybridSearchService {
  constructor(
    private readonly vectors: VectorStore,
    private readonly ai: AiService,
    private readonly prisma: PrismaService,
  ) {}

  async search(params: SearchParams) {
    const limit = params.limit ?? 10;
    const embedding = await this.ai.embedQuery(params.query);

    const vectorHits = await this.vectors.search(
      params.organizationId,
      embedding,
      20,
      params.categoryId,
    );

    const keywordHits = await this.prisma.knowledgeEntry.findMany({
      where: {
        organizationId: params.organizationId,
        OR: [
          { title: { contains: params.query, mode: 'insensitive' } },
          { answer: { contains: params.query, mode: 'insensitive' } },
        ],
      },
      select: { id: true, title: true, answer: true },
      take: 20,
    });

    const fused = this.fuse(vectorHits, keywordHits, params.categoryId);
    return fused.slice(0, limit);
  }

  private fuse(
    vectorHits: Awaited<ReturnType<VectorStore['search']>>,
    keywordHits: { id: string; title: string; answer: string }[],
    categoryId?: string,
  ) {
    const scores = new Map<string, { score: number; text: string; sourceType: string; sourceId: string }>();

    vectorHits.forEach((hit, rank) => {
      const rrf = 1 / (60 + rank + 1);
      const boost = categoryId ? 1.1 : 1;
      scores.set(hit.id, {
        score: hit.score * 0.5 + rrf * boost,
        text: hit.text,
        sourceType: hit.sourceType,
        sourceId: hit.sourceId,
      });
    });

    keywordHits.forEach((hit, rank) => {
      const rrf = 1 / (60 + rank + 1);
      const existing = scores.get(hit.id);
      const merged = {
        score: (existing?.score ?? 0) + rrf,
        text: hit.answer,
        sourceType: 'entry',
        sourceId: hit.id,
      };
      scores.set(hit.id, merged);
    });

    return [...scores.entries()]
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.score - a.score);
  }
}