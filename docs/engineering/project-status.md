# RFP Studio — what is done & what to do next

Copy this file (or sections) into your next Cursor prompt.

---

## Completed (as of this doc)

### Monorepo & ops

- `pnpm` workspace: `apps/api` (NestJS), `apps/web` (Vite + React 18)
- Docker: Postgres+pgvector (**port 5433**), Redis (**6380**), optional MinIO
- `.env.example`, README, API `Dockerfile`
- `.cursor/rules/backend.mdc` from BACKEND_PLAN
- Tests: `categories.service.spec.ts`, e2e health + auth flow (`pnpm test`, `pnpm test:e2e` green)
- Auth: JWT, roles, bcryptjs; **custom OAuth** (`User` + `UserIdentity`, Google live; Azure/Okta via `OAuthProviderPort`)
- Migration: `20261123161742_oauth_identities`

### Backend (NestJS) — per `BACKEND_PLAN_NESTJS.md`

- Layers: controller → service → repository (+ infra ports)
- Modules: auth, users, orgs, **categories** (template), domains, frameworks, knowledge-hub, documents, search (hybrid + pgvector), **ai (fake providers)**, rfps, ingestion (BullMQ), questions, answers, assignments, reviews, comments, pipeline, export, notifications, dashboard, learning, audit, health
- Swagger: `/docs`, prefix `/api/v1`
- Seed: demo org via `SEED_*` vars in `apps/api/.env` (see `.env.example`), category list

### RFP file library (dynamic, from disk)

- Folder: [`rfp-xpedioo/RFP`](./RFP) — one subfolder per customer (Bank of Maharashtra, Circana, Goa SOC, …)
- API: `GET /rfp-library/clients`, `GET /rfp-library/clients/:slug?path=…`, `GET …/download?path=…`
- Env: `RFP_LIBRARY_ROOT` (optional; defaults to `../../RFP` from `apps/api`)
- Web: **RFPs → Local library** (`/rfps/library`) — no hardcoded customer list

### Frontend

- **Web layout**: `config/` (routes nav), `pages/` (route screens), `components/` (ui + layout + domain widgets), `features/` (cross-cutting UX e.g. search), `lib/` (api-client, tokens helpers), `hooks/`, `context/`
- API origin: single `apps/web/src/lib/api-config.ts` (`VITE_API_BASE_URL`)
- Apple design tokens (`DESIGN-apple.md`) + **SF / system UI stack** + Inter fallback with tight tracking
- Shell aligned with **service-buddha** patterns: sticky desktop header, mobile fixed header + spacer, collapsible/pinnable sidebar (icon rail), footer, centered search in header
- **Header**: logo only (no “RFP Studio / Accelerate proposals” tagline); trim fix for page titles
- **Footer**: compact © Xpedioo + product name (platform-ui style)
- **Login**: email/password only in UI (OAuth backend retained but optional / unconfigured)
- **Docs** under `docs/`; fonts under `assets/fonts/` (see README there)
- shadcn-style UI primitives, TanStack Query, JWT auth
- Routes: dashboard, categories, rfps (+ library, upload, detail), knowledge, documents, search, pipeline, assignments, reviews, settings, notifications
- Live API on: dashboard summary, categories overview, rfps list, notifications, search, **rfp-library**

---

## Known gaps (honest)

| Area | Gap |
|------|-----|
| UI parity | No workspace switcher, domain tree, global search service, clocks/widgets like service-buddha |
| RFP library → DB | Browse/download works; **one-click “Import into RFP workspace”** not wired end-to-end |
| Ingestion | Simplified parsers/fake LLM; not production parity with plan §8.9 |
| MinIO | Image pull may fail locally; S3 adapter may need MinIO or env |
| Pipeline UX | Board loads from API; stage transitions still from RFP detail (no drag-and-drop) |
| Some screens | Assignments, reviews, settings tabs still thin vs API surface |
| Categories seed | DB seed categories ≠ customer folder names (library is separate dynamic source) |

---

## NOT started (deferred — **AI autofill / assist**)

Do **not** implement until you ask in a follow-up. Planned scope:

1. **Question extraction** on library upload: queue → parsers → `LlmProvider.generateJson` (Zod) → persist questions + `sourceRef`
2. **Draft answers** from knowledge hub: hybrid search + category guidance + citations + confidence/GAP
3. **Autofill UI**: per-question draft/regenerate, bulk draft, promote to knowledge
4. **Compliance / annexure assist**: suggest cell fills for xlsx from retrieved passages (export strategies)
5. **Human-in-the-loop**: review, approve, learning loop into knowledge hub
6. **Real providers**: `LLM_PROVIDER=anthropic`, embeddings HTTP, AiRun logging, eval set in `test/ai-evals/`

---

## Suggested next prompts (copy one block)

### A — UI polish (service-buddha closer)

> Match service-buddha platform-ui: secondary drawer for ITSM-style sub-nav, DataGrid for lists, profile dropdown styling, footer version strip, favicon from logo. Keep Apple blue tokens. Reference `service-buddha/apps/frontend/platform-ui/src/components/common/*`.

### B — Library → working RFP

> From `/rfps/library`, add “Import as RFP”: pick category from API, POST `/rfps` with file from library path, trigger ingestion, redirect to `/rfps/:id` progress. No hardcoded clients.

### C — AI phase 5 (when ready)

> Implement BACKEND_PLAN §8.11 drafting + §8.9 ingestion with fake LLM tests; wire question detail UI for draft/regenerate and citations. Do not skip Zod prompt schemas or AiRun logs.

### D — Category hub + library bridge

> Derive suggested categories from library folder names; optional map `RFP/<Client>` → default category; dashboard counts include library file totals.

---

## How to run

```bash
docker compose up -d postgres redis
pnpm install
cd apps/api && pnpm exec prisma migrate dev && pnpm seed && pnpm dev
cd apps/web && pnpm dev
```

Login: credentials from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `apps/api/.env`

---

## File map

| Path | Purpose |
|------|---------|
| `BACKEND_PLAN_NESTJS.md` | Backend source of truth |
| `DESIGN-apple.md` | Visual tokens |
| `RFP/` | Customer RFP assets (dynamic library root) |
| `apps/api/src/modules/rfp-library/` | Library scanner API |
| `apps/web/src/components/layout/` | Header, Sidebar, Footer |
| `apps/web/src/pages/rfps/RfpLibraryPage.tsx` | Library UI |