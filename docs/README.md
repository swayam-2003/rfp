# RFP Studio documentation

Planning and architecture reference for the XpediOo RFP Studio monorepo. **Runtime code** lives in `apps/api` and `apps/web`.

## Start here

| Document | Purpose |
|----------|---------|
| [**../README.md**](../README.md) | **Product overview**, features available today, quick start, routes |
| [engineering/project-status.md](./engineering/project-status.md) | Gap list and suggested next engineering tasks |
| [architecture/backend-plan-nestjs.md](./architecture/backend-plan-nestjs.md) | NestJS modules, API contracts, phased delivery (source of truth for backend shape) |
| [architecture/workspace-backend.md](./architecture/workspace-backend.md) | Workspace document store, collections, ingest, AI |
| [design/apple-design-system.md](./design/apple-design-system.md) | Typography, color, layout tokens for the web app |
| [../assets/fonts/README.md](../assets/fonts/README.md) | Licensed SF Pro / SF Mono setup |

## Workspace domains (conceptual)

```text
Qualify → Answer → Review → Export → Emails
         ↑
    ingest (parse/create) + pipeline stages
         ↑
    document store: rfps, rfps/{id}/reqs, library, access, team, …
```

## Keeping docs honest

When you ship a user-visible feature, update:

1. Root [`README.md`](../README.md) — **What you can do today**
2. [`engineering/project-status.md`](./engineering/project-status.md) — move items from gaps to done