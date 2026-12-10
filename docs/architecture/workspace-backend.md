# RFP workspace backend

NestJS module: `apps/api/src/modules/workspace/`

## Layout

| Folder | Responsibility |
|--------|----------------|
| `core/` | Collection paths, progress math, IDs, path validation |
| `document-store/` | List/read/write documents + SSE live sync |
| `access/` | Role matrix from `access/config` |
| `rfp-workspace/` | RFP + requirement HTTP and progress refresh |
| `ingest/` | Upload parse + create RFP (DTOs in `ingest/dto/`) |
| `collections/` | Read-only top-level named collections |
| `users/` | Directory search + profile batch lookup |
| `assignments/` | SME asks |
| `export/` | Compliance matrix `.xlsx` |
| `ai/` | Prompt completion + per-requirement AI draft |
| `admin/` | Backup restore |
| `blobs/` | File upload/download |
| `settings/` | Access config PATCH |
| `audit/` | Per-user audit list |
| `config/` | Public signup/AI flags + `/workspace/me` |

## API prefix

All routes are under `api/v1/workspace/…` (documents, rfps, ingest, assignments, etc.).

## Rules

- Controllers stay thin; DTOs live beside controllers in `dto/` folders.
- Prisma only in `PrismaDocumentRecordRepository` and `BlobStorageService`.
- Live sync via `DocumentSyncService` (injected into store, no controller logic).

Legacy Prisma `rfps` / `questions` modules remain for gradual migration; **workspace documents** back the React RFP workspace UI.