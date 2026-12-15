# @rfp/api

NestJS backend for RFP Studio.

- **Product surface:** `src/modules/workspace/` — document store, ingest, AI completion, export, access, directory.
- **Platform modules:** `src/modules/` — auth, categories, documents, search, pipeline, etc. per [backend plan](../../docs/architecture/backend-plan-nestjs.md).

## Commands

```bash
pnpm install          # from repo root, once
pnpm dev              # nest start --watch (from this folder)
pnpm run build
pnpm test
pnpm test:e2e
pnpm exec prisma migrate deploy
pnpm seed
```

Env: copy `.env.example` → `.env`.  
Full setup: [root README](../../README.md).

Swagger: http://localhost:3000/docs (when running).