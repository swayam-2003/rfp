export type AiProviderId =
  | 'fake'
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'openrouter'
  | 'ollama';

export type UserAiPreferences = {
  provider: AiProviderId;
  model?: string;
  apiKeyCiphertext?: string;
  keyHint?: string;
};

export type UserAiPublicConfig = {
  provider: AiProviderId;
  model?: string;
  keyHint?: string;
  configured: boolean;
  /** From apps/api/.env LLM_PROVIDER — wins over mismatched personal keys. */
  serverLlmProvider: AiProviderId;
  personalKeyActive: boolean;
};

export type UserPreferences = {
  ai?: UserAiPreferences;
};
