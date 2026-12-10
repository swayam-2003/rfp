import { Injectable } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { AiRunService } from './ai-run.service';
import { EmbeddingProvider } from './ports/embedding.provider';
import { LlmJsonRequest } from './ports/llm.provider';
import { LlmRouterService } from './llm-router.service';

@Injectable()
export class AiService {
  constructor(
    private readonly llmRouter: LlmRouterService,
    private readonly embeddings: EmbeddingProvider,
    private readonly runs: AiRunService,
  ) {}

  async generateJson<T extends ZodTypeAny>(req: LlmJsonRequest<T>) {
    const provider = await this.llmRouter.forUser(req.userId);
    try {
      const result = await provider.generateJson(req);
      await this.runs.log({
        organizationId: req.organizationId,
        purpose: req.purpose,
        model: req.userId ? 'user-configured' : 'fake',
        success: true,
      });
      return result.data;
    } catch (err) {
      await this.runs.log({
        organizationId: req.organizationId,
        purpose: req.purpose,
        model: req.userId ? 'user-configured' : 'fake',
        success: false,
      });
      throw err;
    }
  }

  embed(texts: string[]) {
    return this.embeddings.embed(texts);
  }

  embedQuery(text: string) {
    return this.embeddings.embed([text]).then((rows) => rows[0]);
  }
}