import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { AppConfigService } from '../../../config/app-config.service';
import { EmbeddingProvider } from '../ports/embedding.provider';

@Injectable()
export class OllamaEmbeddingProvider extends EmbeddingProvider {
  readonly dimensions: number;

  constructor(private readonly config: AppConfigService) {
    super();
    this.dimensions = config.ai.embeddingDimensions;
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (!texts.length) return [];
    const out: number[][] = [];
    for (const text of texts) {
      out.push(await this.embedOne(text));
    }
    return out;
  }

  private async embedOne(text: string): Promise<number[]> {
    const nativeBase = this.config.ai.ollamaBaseUrl
      .replace(/\/v1\/?$/, '')
      .replace(/\/$/, '');
    const res = await fetch(`${nativeBase}/api/embeddings`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: this.config.ai.ollamaEmbedModel,
        prompt: text.slice(0, 8000),
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new ServiceUnavailableException(
        `Ollama embeddings error (${res.status}): ${body.slice(0, 200)}`,
      );
    }
    const payload = (await res.json()) as { embedding?: number[] };
    const vec = payload.embedding ?? [];
    if (!vec.length) throw new ServiceUnavailableException('Empty embedding');
    return this.fitDims(vec);
  }

  private fitDims(vec: number[]): number[] {
    if (vec.length === this.dimensions) return vec;
    if (vec.length > this.dimensions) return vec.slice(0, this.dimensions);
    return vec.concat(new Array(this.dimensions - vec.length).fill(0));
  }
}