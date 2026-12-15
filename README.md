# RFP Studio (Xpedioo)

Enterprise proposal workspace — NestJS API + React web UI.

## Repository layout

| Path | Role |
|------|------|
| `apps/api` | NestJS backend |
| `apps/web` | Vite + React UI |
| `assets/fonts` | SF Pro / SF Mono installers + optional `web/*.woff2` |
| `docs/` | Architecture, design system, project status |
| `RFP/` | Local customer library (gitignored; optional disk path for browse API) |

See [docs/README.md](./docs/README.md).

## Quick start (local login)

```bash
# From repo root
cp docker-compose.env.example docker-compose.env
docker compose up -d postgres redis seaweed-master seaweed-volume seaweed-filer

cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

pnpm install

cd apps/api
pnpm exec prisma migrate deploy
pnpm seed
pnpm dev
```

In a **second terminal** (API must be up for sign-in):

```bash
# From repo root
pnpm dev:web
```

Or run both: `pnpm dev` from repo root.

- Web: http://localhost:5173  
- API health: http://localhost:3000/api/v1/health  
- Swagger: http://localhost:3000/docs  

### Demo login (after `pnpm seed`)

Use `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `apps/api/.env` (see `.env.example`).
Optional: set `VITE_DEV_SEED_EMAIL` / `VITE_DEV_SEED_PASSWORD` in `apps/web/.env` for the dev login hint on the sign-in page.

### Google sign-in (optional)

Studio SSO is **Google only**. In `apps/api/.env`:

```
GOOGLE_OAUTH_CLIENT_ID=...
GOOGLE_OAUTH_CLIENT_SECRET=...
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/v1/auth/oauth/google/callback
WEB_URL=http://localhost:5173
```

Register the redirect URI in Google Cloud Console. After Google returns, the API redirects to `{WEB_URL}/auth/callback?exchange=…` and the web app exchanges that code for JWT tokens.

Typography: add licensed `woff2` files under `assets/fonts/web`, then `pnpm --filter @rfp/web run fonts:sync`. See [assets/fonts/README.md](./assets/fonts/README.md).

## Scripts (root)

| Command | Description |
|---------|-------------|
| `pnpm dev` | API + web in parallel |
| `pnpm dev:api` | Nest watch only |
| `pnpm dev:web` | Vite only |
| `pnpm build` | Production build |
| `pnpm test` | API unit tests |

### Object storage

| Profile | Env |
|---------|-----|
| **SeaweedFS** (default) | `OBJECT_STORAGE_PROVIDER=seaweedfs`, filer at `http://localhost:8888` |
| **MinIO / S3** | `docker compose --profile minio up -d` and `OBJECT_STORAGE_PROVIDER=s3` |

Health check reports `storage` and `storageProvider`.