# @rfp/web

Vite + React 18 UI for RFP Studio.

- **Routes:** `src/App.tsx`
- **Deal workspace:** `src/pages/workspace/`, `src/features/rfp-workspace/`
- **Pipeline:** `src/features/pipeline/`
- **API base URL:** `src/lib/api-config.ts` only (`VITE_API_BASE_URL`)

## Commands

```bash
pnpm dev              # from repo root: pnpm dev:web
pnpm run build
pnpm run fonts:sync   # copy licensed woff2 from assets/fonts/web
```

Design tokens: `src/styles/apple-tokens.css`.  
Full setup: [root README](../../README.md).