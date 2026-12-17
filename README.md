# RFP Studio (XpediOo)

End-to-end workspace for **reading tenders**, **qualifying deals**, **drafting compliance answers**, **reviewing**, and **exporting** — built for PSU / enterprise RFPs (compliance matrices, annexures, SOC-style clause numbering).

| Layer | Stack |
|--------|--------|
| **API** | NestJS · Prisma · Postgres (+ pgvector) · Redis · JWT auth |
| **Web** | React 18 · Vite · TanStack Query · Apple-inspired design tokens |
| **Storage** | Workspace documents in Postgres; binaries via SeaweedFS or S3/MinIO |
| **AI** | Pluggable LLM (OpenAI, Anthropic, OpenRouter, Gemini, **Ollama**) + Zod-validated prompts |

---

## What you can do today

### Home & pipeline

- **Workspace home** (`/`) — upload RFPs, sample walkthrough, live-synced **Kanban pipeline** (Qualify → Drafting → Review → Ready → Submitted → Closed).
- **Drag-and-drop** cards between columns; closing an RFP picks Won / Lost / No-bid / Regret.
- **Right-click or ⋯ menu** on pipeline cards — open workspace, view details, **delete RFP** (requirements + header removed).

### RFP workspace (per deal)

Five guided steps on `/rfps/:id/workspace/:step`:

| Step | Purpose |
|------|---------|
| **1 · Qualify** | RFP card (buyer, dates, value), **Go / No-Go** assessment (AI when keys configured), regret / approach notes |
| **2 · Answer** | Requirement list, filters, **AI draft** per question, approve flow, export preview, SME-oriented UI |
| **3 · Review & sign-off** | Readiness checks before submission |
| **4 · Export & submit** | Download filled **compliance matrix** (`.xlsx`) |
| **5 · Emails & outcome** | AI-assisted outcome emails |

Data is stored in the **workspace document model** (`rfps`, `rfps/{id}/reqs`, library pairs, access config) with **live sync** in the browser (no manual refresh for teammate edits).

### Ingest & parsing

- **Multi-file upload** with chunked sessions (large annexures), progress, cancel.
- **Excel / Word / PDF / text** — extract RFP card fields + requirement rows.
- **Compliance-matrix aware** — header detection (Requirement + Mandatory/Response), skips `Summary` / legend / internal tracker sheets.
- **Clause splitting** — `D16.3.1.1`, `Q18.3/1.1`, long ITIL/SOC paragraphs split into answer rows.
- **Multi-file merge** — per-file dedupe (same clause in Compliance vs Submission annexures is kept separately).
- **AI fallback** when structured parse is sparse; ingest prompts tuned for govt / PSU matrices (Circana-style, StockHolding annexures).
- Create modes: **Qualify only**, **+ Assess Go/No-Go**, **+ AI-draft answers**; batched writes for large matrices (~350+ rows).

### Knowledge & content

- **Answer library** and facts (captured from approved answers).
- **Knowledge hub** — source uploads into workspace collections.
- **Documents** page — org source files (rename, replace, delete).
- **Local RFP library** (`/rfps/library`) — browse customer folders on disk (`RFP/`); download; not auto-imported into workspace yet.
- **Search** — hybrid search module (API); UI wired to workspace search endpoints where configured.

### People, access & settings

- **Roles & access** matrix (studio permissions: create RFP, manage card, edit/approve answers, etc.).
- **Team directory** — people, profiles, SME assignment hooks.
- **Settings** — general, verticals, assignment defaults, certificate alerts, **AI keys / models** (`/settings/ai`).

### Assistant & help

- **Ask XpediOo** — floating assistant + full `/assistant` page (context from open RFP / requirements when available).
- **In-app help** (`/help`) — step guides linked from the workspace.

### Platform API (classic modules)

Alongside the **workspace** surface, the API still exposes the phased Nest plan: **categories**, **domains**, **frameworks**, **documents**, **rfps** (legacy), **ingestion** (BullMQ), **questions/answers**, **pipeline**, **dashboard**, **audit**, **notifications**, **export**, etc. The **product UI** is centered on `workspace/*`; some admin routes are thinner in the web app.

---

## Repository layout

| Path | Role |
|------|------|
| [`apps/api`](./apps/api) | NestJS backend — `workspace`, auth, AI, ingest, document store |
| [`apps/web`](./apps/web) | Vite + React UI |
| [`docs/`](./docs/README.md) | Architecture, design system, engineering status |
| [`assets/fonts`](./assets/fonts/README.md) | SF Pro / SF Mono (optional licensed web fonts) |
| `RFP/` | Local customer library root (often gitignored); `RFP_LIBRARY_ROOT` |

Backend conventions: [`docs/architecture/backend-plan-nestjs.md`](./docs/architecture/backend-plan-nestjs.md) and [`.cursor/rules/backend.mdc`](./.cursor/rules/backend.mdc).

---

## Quick start (local)

**Prerequisites:** Node ≥ 20, pnpm, Docker.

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

Second terminal (API must be running for sign-in):

```bash
pnpm dev:web    # from repo root
# or: pnpm dev  # API + web together
```

| URL | Service |
|-----|---------|
| http://localhost:5173 | Web app |
| http://localhost:3000/api/v1/health | API health |
| http://localhost:3000/docs | Swagger |

### Demo login (after `pnpm seed`)

Use `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `apps/api/.env` (see `.env.example`).  
Optional: `VITE_DEV_SEED_EMAIL` / `VITE_DEV_SEED_PASSWORD` in `apps/web/.env` for the dev login hint.

### Google sign-in (optional)

In `apps/api/.env`:

```env
GOOGLE_OAUTH_CLIENT_ID=...
GOOGLE_OAUTH_CLIENT_SECRET=...
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/v1/auth/oauth/google/callback
WEB_URL=http://localhost:5173
```

Register the redirect URI in Google Cloud Console.

### AI (optional but recommended for drafting / assess)

In `apps/api/.env`, set e.g. `LLM_PROVIDER=openai` and `OPENAI_API_KEY=...`, or Anthropic / OpenRouter / Gemini per `.env.example`.  
For **local Ollama** (14B parse + 7B chat + nomic embeddings): start `ollama serve`, confirm `ollama list`, then in `apps/api/.env` set `LLM_PROVIDER=ollama`. Full commands: [docs/ollama-local-ai.md](docs/ollama-local-ai.md).  
Users can also store per-user keys via **Settings → AI & models** when encryption is configured (`APP_ENCRYPTION_KEY`).

### Object storage

| Profile | Configuration |
|---------|----------------|
| **SeaweedFS** (default) | `OBJECT_STORAGE_PROVIDER=seaweedfs`, filer `http://localhost:8888` |
| **MinIO / S3** | `docker compose --profile minio up -d`, `OBJECT_STORAGE_PROVIDER=s3` |

---

## Scripts (repo root)

| Command | Description |
|---------|-------------|
| `pnpm dev` | API + web in parallel |
| `pnpm dev:api` | Nest watch (`apps/api`) |
| `pnpm dev:web` | Vite (`apps/web`) |
| `pnpm build` | Production build (all packages) |
| `pnpm test` | API unit tests (Jest) |
| `pnpm test:e2e` | API e2e (health, auth) |

---

## Web routes (main)

| Route | Screen |
|-------|--------|
| `/` | Workspace home + ingest + pipeline |
| `/rfps` | RFP list + pipeline |
| `/rfps/:id/workspace/*` | 5-step deal workspace |
| `/rfps/library` | On-disk customer library |
| `/pipeline` | Pipeline board |
| `/knowledge` | Knowledge hub |
| `/documents` | Source documents |
| `/search` | Search |
| `/assistant` | Ask XpediOo |
| `/settings`, `/settings/ai` | Org + AI settings |
| `/assignments`, `/reviews`, `/notifications`, `/audit`, `/leadership` | Supporting views |

---

## Workspace API surface (representative)

Prefix: `/api/v1/workspace/…`

| Area | Examples |
|------|----------|
| **RFPs** | `GET/PATCH/DELETE workspace/rfps`, requirements patch |
| **Ingest** | `POST ingest/parse`, `ingest/create`, chunked `ingest/upload/sessions/.../parse` |
| **AI** | `POST ai/rfps/:id/assess`, per-requirement `draft`, `auto-after-go`, emails |
| **Export** | `GET rfps/:id/export/compliance-matrix.xlsx` |
| **Access** | `GET/PATCH settings/access` |
| **Documents** | Generic document store read/write/list (live sync) |

Full contracts: Swagger at `/docs`.

---

## Known gaps & roadmap

| Area | Status |
|------|--------|
| **Library → workspace** | Browse/download works; one-click import from `/rfps/library` not fully wired |
| **Classic vs workspace** | Some legacy `/rfps` Nest modules exist; UI is workspace-first |
| **Embeddings** | Default `EMBEDDING_PROVIDER=fake`; hybrid search needs real embeddings in prod |
| **Assignments / reviews UI** | API exists; screens lighter than workspace |
| **AI autofill at scale** | Drafting + assess live; continuous learning / eval harness still evolving |

Detail: [`docs/engineering/project-status.md`](./docs/engineering/project-status.md).

---

## Typography

Licensed Apple fonts: add `woff2` under `assets/fonts/web`, then:

```bash
pnpm --filter @rfp/web run fonts:sync
```

See [`assets/fonts/README.md`](./assets/fonts/README.md). Without licensed files, the UI falls back to system UI / Inter.

---

## License & product

© XpediOo — internal / customer deployment. See your org for licensing terms.