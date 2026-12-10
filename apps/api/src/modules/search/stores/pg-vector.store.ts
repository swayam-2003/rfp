import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { VectorHit, VectorStore } from '../ports/vector.store';

@Injectable()
export class PgVectorStore extends VectorStore {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async search(
    organizationId: string,
    embedding: number[],
    limit: number,
    categoryId?: string,
  ): Promise<VectorHit[]> {
    const vector = `[${embedding.join(',')}]`;
    const categoryFilter = categoryId
      ? Prisma.sql`AND EXISTS (
          SELECT 1 FROM "SourceDocumentCategory" sdc
          WHERE sdc."documentId" = dc."documentId" AND sdc."categoryId" = ${categoryId}
        )`
      : Prisma.empty;

    const rows = await this.prisma.$queryRaw<
      { id: string; score: number; text: string; document_id: string | null; entry_id: string | null }[]
    >(Prisma.sql`
      SELECT dc.id,
        1 - (dc.embedding <=> ${vector}::vector) AS score,
        dc.text,
        dc."documentId" AS document_id,
        dc."entryId" AS entry_id
      FROM "DocumentChunk" dc
      LEFT JOIN "SourceDocument" sd ON sd.id = dc."documentId"
      LEFT JOIN "KnowledgeEntry" ke ON ke.id = dc."entryId"
      WHERE dc.embedding IS NOT NULL
        AND (sd."organizationId" = ${organizationId} OR ke."organizationId" = ${organizationId})
        ${categoryFilter}
      ORDER BY dc.embedding <=> ${vector}::vector
      LIMIT ${limit}
    `);

    return rows.map((r) => ({
      id: r.id,
      score: Number(r.score),
      text: r.text,
      sourceType: r.entry_id ? 'entry' : 'chunk',
      sourceId: r.entry_id ?? r.document_id ?? r.id,
    }));
  }

  async upsert(chunkId: string, embedding: number[]) {
    const vector = `[${embedding.join(',')}]`;
    await this.prisma.$executeRaw`
      UPDATE "DocumentChunk"
      SET embedding = ${vector}::vector
      WHERE id = ${chunkId}
    `;
  }
}