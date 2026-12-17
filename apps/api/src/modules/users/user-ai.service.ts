import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { SecretsCryptoService } from '../../infra/crypto/secrets-crypto.service';
import { PrismaService } from '../../database/prisma.service';
import { AppConfigService } from '../../config/app-config.service';
import {
  userFallbackLlm,
  userOverridesOrgLlm,
} from '../ai/llm-router.resolve';
import {
  UserAiPreferences,
  UserAiPublicConfig,
  UserPreferences,
  type AiProviderId,
} from './user-ai.types';

export type ResolvedUserAiCredentials = {
  provider: AiProviderId;
  model?: string;
  apiKey?: string;
};

@Injectable()
export class UserAiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly crypto: SecretsCryptoService,
    private readonly config: AppConfigService,
  ) {}

  async getPublicConfig(userId: string): Promise<UserAiPublicConfig> {
    const prefs = await this.readAiPrefs(userId);
    const serverLlmProvider = this.config.ai.llmProvider;
    const creds = await this.getCredentials(userId);
    const personalKeyActive =
      serverLlmProvider === 'ollama'
        ? false
        : serverLlmProvider !== 'fake'
          ? userOverridesOrgLlm(serverLlmProvider, creds)
          : userFallbackLlm(creds);
    const base = {
      provider: prefs?.provider ?? 'fake',
      model: prefs?.model,
      keyHint: prefs?.keyHint,
      serverLlmProvider,
      personalKeyActive,
    };
    if (!prefs?.apiKeyCiphertext && prefs?.provider !== 'fake') {
      return { ...base, configured: false };
    }
    return {
      ...base,
      configured: Boolean(prefs?.apiKeyCiphertext) || prefs?.provider === 'fake',
    };
  }

  async getCredentials(userId: string): Promise<ResolvedUserAiCredentials> {
    const prefs = await this.readAiPrefs(userId);
    if (!prefs) return { provider: 'fake' };
    return {
      provider: prefs.provider ?? 'fake',
      model: prefs.model,
      apiKey: prefs.apiKeyCiphertext
        ? this.crypto.decrypt(prefs.apiKeyCiphertext)
        : undefined,
    };
  }

  async updateConfig(
    userId: string,
    input: {
      provider: AiProviderId;
      model?: string;
      apiKey?: string;
      clearKey?: boolean;
    },
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const current = this.parsePreferences(user.preferences);
    const nextAi: UserAiPreferences = {
      provider: input.provider,
      model: input.model?.trim() || undefined,
      apiKeyCiphertext: current.ai?.apiKeyCiphertext,
      keyHint: current.ai?.keyHint,
    };

    if (input.clearKey) {
      delete nextAi.apiKeyCiphertext;
      delete nextAi.keyHint;
    } else if (input.apiKey?.trim()) {
      const key = input.apiKey.trim();
      nextAi.apiKeyCiphertext = this.crypto.encrypt(key);
      nextAi.keyHint = key.slice(-4);
    }

    const server = this.config.ai.llmProvider;
    if (input.provider === 'ollama' && server !== 'ollama') {
      throw new BadRequestException(
        'Ollama is enabled only when apps/api/.env sets LLM_PROVIDER=ollama',
      );
    }
    if (server !== 'fake' && input.provider !== 'fake' && input.provider !== server) {
      throw new BadRequestException(
        `Server uses LLM_PROVIDER=${server}; personal key must use the same provider or stay on demo`,
      );
    }
    if (input.provider !== 'fake' && input.provider !== 'ollama' && !nextAi.apiKeyCiphertext) {
      throw new BadRequestException('API key is required for this provider');
    }

    const preferences: UserPreferences = { ...current, ai: nextAi };
    await this.prisma.user.update({
      where: { id: userId },
      data: { preferences: preferences as Prisma.InputJsonValue },
    });

    return this.getPublicConfig(userId);
  }

  async clearConfig(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const current = this.parsePreferences(user.preferences);
    const { ai: _removed, ...rest } = current;
    await this.prisma.user.update({
      where: { id: userId },
      data: { preferences: rest as Prisma.InputJsonValue },
    });
    return this.getPublicConfig(userId);
  }

  private async readAiPrefs(userId: string): Promise<UserAiPreferences | undefined> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    return this.parsePreferences(user.preferences).ai;
  }

  private parsePreferences(raw: unknown): UserPreferences {
    if (!raw || typeof raw !== 'object') return {};
    return raw as UserPreferences;
  }
}