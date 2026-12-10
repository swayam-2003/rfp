import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../../config/app-config.service';
import { EmbeddingProvider } from '../ports/embedding.provider';

function hashToVec(text: string, dims: number): number[] {
  const vec = new Array<number>(dims).fill(0);
  for (let i = 0; i < text.length; i++) {
    vec[i % dims] += text.charCodeAt(i) / 255;
  }
  const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
  return vec.map((v) => v / norm);
}

@Injectable()
export class FakeEmbeddingProvider extends EmbeddingProvider {
  readonly dimensions: number;

  constructor(config: AppConfigService) {
    super();
    this.dimensions = config.ai.embeddingDimensions;
  }

  embed(texts: string[]): Promise<number[][]> {
    return Promise.resolve(texts.map((t) => hashToVec(t, this.dimensions)));
  }
}