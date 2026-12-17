import { Module } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service';
import { FakeEmbeddingProvider } from './adapters/fake-embedding.provider';
import { FakeLlmProvider } from './adapters/fake-llm.provider';
import { AnthropicLlmProvider } from './adapters/anthropic-llm.provider';
import { GeminiLlmProvider } from './adapters/gemini-llm.provider';
import { OpenAiLlmProvider } from './adapters/openai-llm.provider';
import { OpenRouterLlmProvider } from './adapters/openrouter-llm.provider';
import { OllamaLlmProvider } from './adapters/ollama-llm.provider';
import { OllamaEmbeddingProvider } from './adapters/ollama-embedding.provider';
import { AiRunService } from './ai-run.service';
import { AiService } from './ai.service';
import { EmbeddingProvider } from './ports/embedding.provider';
import { UsersModule } from '../users/users.module';
import { LlmRouterService } from './llm-router.service';
import { UserAiController } from '../users/user-ai.controller';

@Module({
  imports: [UsersModule],
  controllers: [UserAiController],
  providers: [
    AiService,
    AiRunService,
    LlmRouterService,
    FakeLlmProvider,
    OpenAiLlmProvider,
    AnthropicLlmProvider,
    GeminiLlmProvider,
    OpenRouterLlmProvider,
    OllamaLlmProvider,
    OllamaEmbeddingProvider,
    FakeEmbeddingProvider,
    {
      provide: EmbeddingProvider,
      useFactory: (
        config: AppConfigService,
        ollama: OllamaEmbeddingProvider,
        fake: FakeEmbeddingProvider,
      ) =>
        config.ai.embeddingProvider === 'ollama' ? ollama : fake,
      inject: [AppConfigService, OllamaEmbeddingProvider, FakeEmbeddingProvider],
    },
  ],
  exports: [
    AiService,
    AiRunService,
    LlmRouterService,
    EmbeddingProvider,
    OllamaEmbeddingProvider,
  ],
})
export class AiModule {}