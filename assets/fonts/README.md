# Typography assets (Xpedioo — RFP Studio)

## Included in repo

- `SF-Pro.dmg` / `SF-Mono.dmg` — Apple font installers (license applies). Use on macOS to install system fonts for local design review.

## Web app (Vite)

Ship **woff2** files under `assets/fonts/web/` (not committed until your team adds them from a licensed export). Expected names:

| File | Use |
|------|-----|
| `SF-Pro-Text-Regular.woff2` | Body UI |
| `SF-Pro-Text-Medium.woff2` | Labels, buttons |
| `SF-Pro-Text-Semibold.woff2` | Emphasis |
| `SF-Pro-Display-Semibold.woff2` | Page titles |

From repo root after adding files:

```bash
pnpm --filter @rfp/web run fonts:sync
```

This copies `assets/fonts/web/*` into `apps/web/public/fonts` for `@font-face` loading.

The UI does **not** fall back to Segoe or system-ui — only `SF Pro Text` / `SF Pro Display` via `@font-face`. Without woff2 files, text may render in the browser’s last-resort font; always run `fonts:sync` after adding weights.

**Windows dev:** Copy woff2 from a Mac export (`SF-Pro.dmg`) or your team’s licensed bundle into `web/`, then `pnpm --filter @rfp/web run fonts:sync` (also runs on `predev` / `prebuild`).