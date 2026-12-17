import { Injectable } from '@nestjs/common';
import { validateEnv, type Env } from './env.schema';

@Injectable()
export class AppConfigService {
  readonly env: Env;

  constructor() {
    this.env = validateEnv(process.env);
  }

  get port() {
    return this.env.PORT;
  }

  get databaseUrl() {
    return this.env.DATABASE_URL;
  }

  get redisUrl() {
    return this.env.REDIS_URL;
  }

  get jwt() {
    return {
      secret: this.env.JWT_SECRET,
      refreshSecret: this.env.JWT_REFRESH_SECRET,
      expiresIn: this.env.JWT_EXPIRES_IN,
      refreshExpiresIn: this.env.JWT_REFRESH_EXPIRES_IN,
    };
  }

  get corsOrigins() {
    return this.env.CORS_ORIGINS.split(',').map((s) => s.trim());
  }

  get objectStorage() {
    return {
      provider: this.env.OBJECT_STORAGE_PROVIDER,
      keyPrefix: this.env.OBJECT_STORAGE_KEY_PREFIX,
      seaweed: {
        filerUrl: this.env.SEAWEEDFS_FILER_URL,
        publicUrl:
          this.env.SEAWEEDFS_PUBLIC_URL || this.env.SEAWEEDFS_FILER_URL,
      },
    };
  }

  get s3() {
    return {
      endpoint: this.env.S3_ENDPOINT,
      bucket: this.env.S3_BUCKET,
      accessKey: this.env.S3_ACCESS_KEY,
      secretKey: this.env.S3_SECRET_KEY,
      region: this.env.S3_REGION,
    };
  }

  get seed() {
    return {
      orgName: this.env.SEED_ORG_NAME,
      adminEmail: this.env.SEED_ADMIN_EMAIL,
      adminPassword: this.env.SEED_ADMIN_PASSWORD,
      adminName: this.env.SEED_ADMIN_NAME,
    };
  }

  get ai() {
    return {
      llmProvider: this.env.LLM_PROVIDER,
      anthropicApiKey: this.env.ANTHROPIC_API_KEY ?? '',
      openaiApiKey: this.env.OPENAI_API_KEY ?? '',
      openaiDefaultModel: this.env.OPENAI_DEFAULT_MODEL,
      openrouterApiKey: this.env.OPENROUTER_API_KEY ?? '',
      openrouterDefaultModel: this.env.OPENROUTER_DEFAULT_MODEL,
      anthropicDefaultModel: this.env.ANTHROPIC_DEFAULT_MODEL,
      geminiDefaultModel: this.env.GEMINI_DEFAULT_MODEL,
      embeddingProvider: this.env.EMBEDDING_PROVIDER,
      embeddingApiKey: this.env.EMBEDDING_API_KEY ?? '',
      embeddingDimensions: this.env.EMBEDDING_DIMENSIONS,
      ollamaBaseUrl: this.env.OLLAMA_BASE_URL,
      ollamaApiKey: this.env.OLLAMA_API_KEY ?? 'ollama',
      ollamaDefaultModel: this.env.OLLAMA_DEFAULT_MODEL,
      ollamaParseModel: this.env.OLLAMA_PARSE_MODEL,
      ollamaAssistantModel: this.env.OLLAMA_ASSISTANT_MODEL,
      ollamaEmbedModel: this.env.OLLAMA_EMBED_MODEL,
      ollamaTemperature: this.env.OLLAMA_TEMPERATURE,
      ingestExtractMaxChunks: this.resolveIngestExtractMaxChunks(),
    };
  }

  private resolveIngestExtractMaxChunks(): number {
    const configured = this.env.INGEST_EXTRACT_MAX_CHUNKS;
    if (configured === 0) return 0;
    if (configured > 0) return configured;
    return this.env.LLM_PROVIDER === 'ollama' ? 24 : 0;
  }

  get oauth() {
    const redirect =
      this.env.GOOGLE_OAUTH_REDIRECT_URI ||
      `http://localhost:${this.env.PORT}/api/v1/auth/oauth/google/callback`;
    return {
      webCallbackUrl: `${this.env.WEB_URL.replace(/\/$/, '')}/auth/callback`,
      xpediooOrgId: this.env.XPEDIOO_ORG_ID || undefined,
      allowedEmailDomains: this.env.OAUTH_ALLOWED_EMAIL_DOMAINS
        ? this.env.OAUTH_ALLOWED_EMAIL_DOMAINS.split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
        : [],
      defaultSsoRole: this.env.OAUTH_DEFAULT_SSO_ROLE,
      google: {
        clientId: this.env.GOOGLE_OAUTH_CLIENT_ID ?? '',
        clientSecret: this.env.GOOGLE_OAUTH_CLIENT_SECRET ?? '',
        redirectUri: redirect,
      },
    };
  }

  get allowSelfRegister() {
    return this.env.ALLOW_SELF_REGISTER;
  }
}