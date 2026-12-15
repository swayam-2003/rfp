# RFP Studio — engineering status

**User-facing feature list:** see the root [README.md](../../README.md). This file tracks engineering gaps and next tasks.

---

## Recently solid (workspace product)

- Workspace **5-step** RFP flow (Qualify → Answer → Review → Export → Emails)
- **Ingest:** multi-file chunked upload, Excel matrix parsing, multi-annexure merge, Summary/meta sheet guards
- **Pipeline** Kanban with drag stage + **context menu** (view / delete)
- **Go/No-Go** assess + patch validation fixes for nested DTOs
- **Access** roles matrix PATCH (whitelist fix on nested `members` / `patch`)
- **Answer** workspace UI (preview, formatting helpers)
- **Compliance export** `.xlsx`
- **AI** drafting, assess, auto-after-go, emails (when LLM keys set)
- **Live document sync** for `rfps` and requirement collections

---

## Known gaps

| Area | Gap |
|------|-----|
| **RFP library → DB** | `/rfps/library` browse/download; no full “import as workspace RFP” flow |
| **Classic Nest UI** | Categories hub, assignments, reviews — thinner than workspace |
| **Embeddings** | Default fake provider; production search needs real embeddings + indexing |
| **Ingest edge cases** | Unusual Excel layouts may still need AI or template-specific rules |
| **E2E** | Limited coverage vs. large workspace surface |
| **MinIO** | Optional; S3 adapter may need local MinIO profile |

---

## Suggested next tasks

### A — Library import

Wire **Import as RFP** from `/rfps/library`: POST ingest from library path, pick category, redirect to workspace.

### B — Ingest templates

Per-customer column maps (e.g. annexure naming) as config, not more `if` branches in parser.

### C — Search & knowledge

Real `EMBEDDING_PROVIDER`, reindex library + approved answers, surface citations in Answer step.

### D — Tests

Expand ingest fixtures (StockHolding annexure sample xlsx in `RFP/` when available).

---

## Run locally

```bash
docker compose up -d postgres redis
pnpm install
cd apps/api && pnpm exec prisma migrate deploy && pnpm seed && pnpm dev
# other terminal
pnpm dev:web
```

Login: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `apps/api/.env`.