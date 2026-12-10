export interface VectorHit {
  id: string;
  score: number;
  sourceType: 'chunk' | 'entry';
  sourceId: string;
  text: string;
  categoryIds?: string[];
}

export abstract class VectorStore {
  abstract search(
    organizationId: string,
    embedding: number[],
    limit: number,
    categoryId?: string,
  ): Promise<VectorHit[]>;

  abstract upsert(chunkId: string, embedding: number[]): Promise<void>;
}