import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { AppConfigService } from '../../config/app-config.service';
import { UserAiService } from '../users/user-ai.service';
import { AnthropicLlmProvider } from './adapters/anthropic-llm.provider';
import { FakeLlmProvider } from './adapters/fake-llm.provider';
import { GeminiLlmProvider } from './adapters/gemini-llm.provider';
import { OpenAiLlmProvider } from './adapters/openai-llm.provider';
import { OpenRouterLlmProvider } from './adapters/openrouter-llm.provider';
import { OllamaLlmProvider } from './adapters/ollama-llm.provider';
import { LlmProvider } from './ports/llm.provider';
import type { AiProviderId } from '../users/user-ai.types';
import {
  userFallbackLlm,
  userOverridesOrgLlm,
} from './llm-router.resolve';

@Injectable()
export class LlmRouterService {
  constructor(
    private readonly userAi: UserAiService,
    private readonly config: AppConfigService,
    private readonly fake: FakeLlmProvider,
    private readonly openai: OpenAiLlmProvider,
    private readonly anthropic: AnthropicLlmProvider,
    private readonly gemini: GeminiLlmProvider,
    private readonly openrouter: OpenRouterLlmProvider,
    private readonly ollama: OllamaLlmProvider,
  ) {}

  private ollamaConfig() {
    const ai = this.config.ai;
    return {
      baseUrl: ai.ollamaBaseUrl,
      apiKey: ai.ollamaApiKey,
      defaultModel: ai.ollamaDefaultModel,
      parseModel: ai.ollamaParseModel,
      assistantModel: ai.ollamaAssistantModel,
      temperature: ai.ollamaTemperature ?? 0,
    };
  }

  private defaultModelFor(provider: AiProviderId): string {
    const ai = this.config.ai;
    if (provider === 'openai') return ai.openaiDefaultModel;
    if (provider === 'anthropic') return ai.anthropicDefaultModel;
    if (provider === 'gemini') return ai.geminiDefaultModel;
    if (provider === 'openrouter') return ai.openrouterDefaultModel;
    if (provider === 'ollama') return ai.ollamaDefaultModel;
    return 'fake';
  }

  private providerSession(
    provider: AiProviderId,
    apiKey: string,
    model: string,
  ): LlmProvider {
    if (provider === 'openai') {
      return this.openai.withCredentials(apiKey, model);
    }
    if (provider === 'anthropic') {
      return this.anthropic.withCredentials(apiKey, model);
    }
    if (provider === 'gemini') {
      return this.gemini.withCredentials(apiKey, model);
    }
    if (provider === 'openrouter') {
      return this.openrouter.withCredentials(apiKey, model);
    }
    if (provider === 'ollama') {
      return this.ollama.withConfig(this.ollamaConfig(), model);
    }
    return this.fake;
  }

  private orgDefaultProvider(): LlmProvider {
    const ai = this.config.ai;
    if (ai.llmProvider === 'openai' && ai.openaiApiKey) {
      return this.openai.withCredentials(
        ai.openaiApiKey,
        ai.openaiDefaultModel,
      );
    }
    if (ai.llmProvider === 'ollama') {
      return this.ollama.withConfig(this.ollamaConfig());
    }
    if (ai.llmProvider === 'openrouter' && ai.openrouterApiKey) {
      return this.openrouter.withCredentials(
        ai.openrouterApiKey,
        ai.openrouterDefaultModel,
      );
    }
    if (ai.llmProvider === 'anthropic' && ai.anthropicApiKey) {
      return this.anthropic.withCredentials(
        ai.anthropicApiKey,
        ai.anthropicDefaultModel,
      );
    }
    // Prefer OpenAI if key present even when provider mis-set in older .env
    if (ai.openaiApiKey) {
      return this.openai.withCredentials(
        ai.openaiApiKey,
        ai.openaiDefaultModel,
      );
    }
    return this.fake;
  }

  orgLlmProvider(): AiProviderId {
    return this.config.ai.llmProvider;
  }

  async forUser(userId?: string): Promise<LlmProvider> {
    const orgProvider = this.orgLlmProvider();
    if (orgProvider === 'ollama') {
      return this.ollama.withConfig(this.ollamaConfig());
    }
    const orgLlm = this.orgDefaultProvider();
    if (userId && orgProvider !== 'fake' && orgLlm !== this.fake) {
      const creds = await this.userAi.getCredentials(userId);
      if (userOverridesOrgLlm(orgProvider, creds)) {
        return this.sessionForCreds(creds);
      }
      return orgLlm;
    }
    if (userId) {
      const creds = await this.userAi.getCredentials(userId);
      if (userFallbackLlm(creds)) {
        return this.sessionForCreds(creds);
      }
    }
    return orgLlm;
  }

  private sessionForCreds(creds: {
    provider: AiProviderId;
    apiKey?: string;
    model?: string;
  }): LlmProvider {
    const model = creds.model ?? this.defaultModelFor(creds.provider);
    return this.providerSession(creds.provider, creds.apiKey!, model);
  }

  async testConnection(
    userId: string,
    input: { provider: AiProviderId; apiKey?: string; model?: string },
  ) {
    const stored = await this.userAi.getCredentials(userId);
    const provider = input.provider;
    const apiKey =
      input.apiKey?.trim() ||
      stored.apiKey ||
      (provider === 'openai'
        ? this.config.ai.openaiApiKey
        : provider === 'openrouter'
          ? this.config.ai.openrouterApiKey
          : provider === 'anthropic'
            ? this.config.ai.anthropicApiKey
            : undefined);
    if (provider !== 'fake' && provider !== 'ollama' && !apiKey) {
      throw new BadRequestException('API key is required to test');
    }
    const model =
      input.model?.trim() ||
      stored.model ||
      this.defaultModelFor(provider);

    const llm =
      provider === 'fake'
        ? this.fake
        : provider === 'ollama'
          ? this.ollama.withConfig(this.ollamaConfig(), model)
          : this.providerSession(provider, apiKey!, model);

    await llm.generateJson({
      organizationId: 'test',
      userId,
      purpose: 'health-check',
      system: 'Reply with JSON only.',
      user: '{"ping":true}',
      schema: z.object({
        ok: z.boolean().optional(),
        ping: z.boolean().optional(),
      }),
    });

    return { ok: true, provider, model };
  }
}
