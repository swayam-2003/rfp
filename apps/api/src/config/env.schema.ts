import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  OBJECT_STORAGE_PROVIDER: z
    .enum(['seaweedfs', 's3', 'memory'])
    .default('seaweedfs'),
  OBJECT_STORAGE_KEY_PREFIX: z.string().default('rfp-studio'),
  SEAWEEDFS_FILER_URL: z.string().default('http://localhost:8888'),
  SEAWEEDFS_PUBLIC_URL: z.string().optional().default(''),
  S3_ENDPOINT: z.string().default('http://localhost:9000'),
  SEED_ORG_NAME: z.string().optional().default('RFP Studio Demo Org'),
  SEED_ADMIN_EMAIL: z.string().optional().default('admin@rfpstudio.local'),
  SEED_ADMIN_PASSWORD: z.string().optional().default(''),
  SEED_ADMIN_NAME: z.string().optional().default('Demo Admin'),
  S3_BUCKET: z.string().default('rfp-files'),
  S3_ACCESS_KEY: z.string().default('minio'),
  S3_SECRET_KEY: z.string().optional().default(''),
  S3_REGION: z.string().default('us-east-1'),
  APP_ENCRYPTION_KEY: z.string().optional().default(''),
  LLM_PROVIDER: z
    .enum(['fake', 'openai', 'anthropic', 'gemini', 'openrouter', 'ollama'])
    .default('fake'),
  OLLAMA_BASE_URL: z.string().optional().default('http://localhost:11434/v1'),
  OLLAMA_API_KEY: z.string().optional().default('ollama'),
  OLLAMA_DEFAULT_MODEL: z
    .string()
    .optional()
    .default('qwen2.5:7b-instruct-q4_K_M'),
  OLLAMA_PARSE_MODEL: z
    .string()
    .optional()
    .default('qwen2.5:14b-instruct-q4_K_M'),
  OLLAMA_ASSISTANT_MODEL: z
    .string()
    .optional()
    .default('qwen2.5:7b-instruct-q4_K_M'),
  ANTHROPIC_API_KEY: z.string().optional().default(''),
  OPENAI_API_KEY: z.string().optional().default(''),
  OPENAI_DEFAULT_MODEL: z.string().optional().default('gpt-4.1'),
  OPENROUTER_API_KEY: z.string().optional().default(''),
  OPENROUTER_DEFAULT_MODEL: z
    .string()
    .optional()
    .default('anthropic/claude-sonnet-5.5'),
  GEMINI_DEFAULT_MODEL: z.string().optional().default('gemini-1.5-flash'),
  ANTHROPIC_DEFAULT_MODEL: z.string().optional().default('claude-sonnet-4-20250514'),
  EMBEDDING_PROVIDER: z.enum(['fake', 'http', 'ollama']).default('fake'),
  EMBEDDING_API_KEY: z.string().optional().default(''),
  EMBEDDING_DIMENSIONS: z.coerce.number().default(384),
  OLLAMA_EMBED_MODEL: z.string().optional().default('nomic-embed-text'),
  OLLAMA_TEMPERATURE: z.coerce.number().optional().default(0),
  /** -1 = auto (all chunks for cloud LLM, 24 for Ollama). 0 = all chunks. */
  INGEST_EXTRACT_MAX_CHUNKS: z.coerce.number().optional().default(-1),
  RFP_LIBRARY_ROOT: z.string().optional().default(''),
  WEB_URL: z.string().default('http://localhost:5173'),
  XPEDIOO_ORG_ID: z.string().optional().default(''),
  OAUTH_ALLOWED_EMAIL_DOMAINS: z.string().optional().default(''),
  GOOGLE_OAUTH_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_OAUTH_REDIRECT_URI: z.string().optional().default(''),
  ALLOW_SELF_REGISTER: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  OAUTH_DEFAULT_SSO_ROLE: z
    .enum(['ADMIN', 'MANAGER', 'CONTRIBUTOR', 'REVIEWER', 'VIEWER'])
    .default('CONTRIBUTOR'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: NodeJS.ProcessEnv): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`);
  }
  return parsed.data;
}