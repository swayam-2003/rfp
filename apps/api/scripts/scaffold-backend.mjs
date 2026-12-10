#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'src');

function w(rel, content) {
  const file = path.join(src, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content.replace(/\n/g, '\r\n') === content ? content : content, 'utf8');
}

const files = {};
const F = (rel, c) => { files[rel] = c; };

// --- config ---
F('config/env.schema.ts', `import { z } from 'zod';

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
  S3_ENDPOINT: z.string().default('http://localhost:9000'),
  S3_BUCKET: z.string().default('rfp-files'),
  S3_ACCESS_KEY: z.string().default('minio'),
  S3_SECRET_KEY: z.string().default('change-me-local-minio'),
  S3_REGION: z.string().default('us-east-1'),
  LLM_PROVIDER: z.enum(['fake', 'anthropic']).default('fake'),
  ANTHROPIC_API_KEY: z.string().optional().default(''),
  EMBEDDING_PROVIDER: z.enum(['fake', 'http']).default('fake'),
  EMBEDDING_API_KEY: z.string().optional().default(''),
  EMBEDDING_DIMENSIONS: z.coerce.number().default(384),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: NodeJS.ProcessEnv): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.flatten().fieldErrors;
    throw new Error(\`Invalid environment: \${JSON.stringify(msg)}\`);
  }
  return parsed.data;
}
`);

F('config/app-config.module.ts', `import { Global, Module } from '@nestjs/common';
import { AppConfigService } from './app-config.service';

@Global()
@Module({
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class AppConfigModule {}
`);

F('config/app-config.service.ts', `import { Injectable } from '@nestjs/common';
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

  get s3() {
    return {
      endpoint: this.env.S3_ENDPOINT,
      bucket: this.env.S3_BUCKET,
      accessKey: this.env.S3_ACCESS_KEY,
      secretKey: this.env.S3_SECRET_KEY,
      region: this.env.S3_REGION,
    };
  }

  get ai() {
    return {
      llmProvider: this.env.LLM_PROVIDER,
      anthropicApiKey: this.env.ANTHROPIC_API_KEY,
      embeddingProvider: this.env.EMBEDDING_PROVIDER,
      embeddingApiKey: this.env.EMBEDDING_API_KEY,
      embeddingDimensions: this.env.EMBEDDING_DIMENSIONS,
    };
  }
}
`);

// Script continues - I'll append via run and use second part
console.log('Run scaffold part 2 for modules');
for (const [rel, content] of Object.entries(files)) {
  w(rel, content);
}
console.log(`Wrote ${Object.keys(files).length} files to src/`);