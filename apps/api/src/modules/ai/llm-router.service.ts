import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AppConfigService } from '../../config/app-config.service';
import { UserAiService } from '../users/user-ai.service';
import { AnthropicLlmProvider } from './adapters/anthropic-llm.provider';
import { FakeLlmProvider } from './adapters/fake-llm.provider';
import { GeminiLlmProvider } from './adapters/gemini-llm.provider';
import { LlmProvider } from './ports/llm.provider';
import type { AiProviderId } from '../users/user-ai.types';

@Injectable()
export class LlmRouterService {
  constructor(
    private readonly userAi: UserAiService,
    private readonly config: AppConfigService,
    private readonly fake: FakeLlmProvider,
    private readonly anthropic: AnthropicLlmProvider,
    private readonly gemini: GeminiLlmProvider,
  ) {}

  async forUser(userId?: string): Promise<LlmProvider> {
    if (!userId) return this.fake;
    const creds = await this.userAi.getCredentials(userId);
    if (creds.provider === 'fake' || !creds.apiKey) return this.fake;

    const model =
      creds.model ??
      (creds.provider === 'anthropic'
        ? this.config.env.ANTHROPIC_DEFAULT_MODEL
        : this.config.env.GEMINI_DEFAULT_MODEL);

    if (creds.provider === 'anthropic') {
      return this.anthropic.withCredentials(creds.apiKey, model);
    }
    if (creds.provider === 'gemini') {
      return this.gemini.withCredentials(creds.apiKey, model);
    }
    return this.fake;
  }

  async testConnection(
    userId: string,
    input: { provider: AiProviderId; apiKey?: string; model?: string },
  ) {
    const stored = await this.userAi.getCredentials(userId);
    const provider = input.provider;
    const apiKey = input.apiKey?.trim() || stored.apiKey;
    if (provider !== 'fake' && !apiKey) {
      throw new BadRequestException('API key is required to test');
    }
    const model =
      input.model?.trim() ||
      stored.model ||
      (provider === 'anthropic'
        ? this.config.env.ANTHROPIC_DEFAULT_MODEL
        : this.config.env.GEMINI_DEFAULT_MODEL);

    const llm =
      provider === 'anthropic'
        ? this.anthropic.withCredentials(apiKey!, model)
        : provider === 'gemini'
          ? this.gemini.withCredentials(apiKey!, model)
          : this.fake;

    await llm.generateJson({
      organizationId: 'test',
      userId,
      purpose: 'health-check',
      system: 'Reply with JSON only.',
      user: '{}',
      schema: z.object({ ok: z.boolean() }),
    });

    return { ok: true, provider, model };
  }
}