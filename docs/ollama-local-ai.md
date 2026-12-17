# Local AI with Ollama (RFP Studio)

**Switching OpenAI ↔ Ollama:** see [ai-providers/README.md](./ai-providers/README.md).

Guide for **offline models** on Windows: chat, **RFP ingest / parsing**, and (manual) embeddings.  
RFP Studio ships an **Ollama adapter** in the API — it is **not enabled until you set** `LLM_PROVIDER=ollama`.

---

## Your install layout

| Item | Path / value |
|------|----------------|
| Ollama app | `D:\AI\Ollama\App` |
| **Weights that `ollama list` sees** | `%USERPROFILE%\.ollama\models` (e.g. `C:\Users\swaya\.ollama\models`) |
| OpenAI-compatible API | `http://localhost:11434/v1` |
| Native API | `http://localhost:11434/api` |

If the User env var `OLLAMA_MODELS` points at an **empty** folder (for example a new `D:\AI\Ollama\models`), `ollama list` is blank even after a successful pull. Either **unset** `OLLAMA_MODELS` or set it to the folder that actually contains `blobs` + `manifests`.

```powershell
# Confirm where the GGUFs live (~18 GB after the four pulls)
Get-ChildItem "$env:USERPROFILE\.ollama\models\manifests" -Recurse -File | Select-Object Name
```

---

## Models you pulled (recommended roles)

| Ollama name | Use in RFP Studio |
|-------------|-------------------|
| **`qwen2.5:14b-instruct-q4_K_M`** | Ingest: card extract, requirement chunks, assess, heavy JSON prompts |
| **`qwen2.5:7b-instruct-q4_K_M`** | Ask XpediOo, light drafts, quick ops |
| **`qwen2.5-coder:7b`** | Editing this repo only — **not** wired as default for RFP parsing |
| **`nomic-embed-text`** | Embeddings / Knowledge search (manual / future; see below) |

On a **Core i7-1355U / 32 GB RAM**, run **one large job at a time** during ingest.

---

## Start Ollama (do this first)

```powershell
# Tray app, or:
& "D:\AI\Ollama\App\ollama.exe" serve

# New PowerShell:
ollama --version
ollama list
# Expect: qwen2.5:14b-instruct-q4_K_M, qwen2.5:7b-instruct-q4_K_M, qwen2.5-coder:7b, nomic-embed-text
```

If the list is empty, the server is looking at the wrong models directory — see layout above.

## Day-to-day Ollama commands

```powershell
# Service / version
ollama --version
ollama list

# Interactive chat (14B = parsing quality, slower)
ollama run qwen2.5:14b-instruct-q4_K_M

# Fast assistant-style chat
ollama run qwen2.5:7b-instruct-q4_K_M

# Coding (Nest/React work on the codebase)
ollama run qwen2.5-coder:7b

# One-shot question
ollama run qwen2.5:7b-instruct-q4_K_M "What is a compliance matrix in one sentence?"
```

### Smoke-test the HTTP API (what RFP Studio uses)

```powershell
$body = @{
  model = "qwen2.5:7b-instruct-q4_K_M"
  messages = @(
    @{ role = "user"; content = "Reply with JSON only: {\"ok\":true}" }
  )
} | ConvertTo-Json -Depth 5

Invoke-RestMethod `
  -Uri "http://localhost:11434/v1/chat/completions" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

### Embeddings (`nomic-embed-text`)

```powershell
$body = @{ model = "nomic-embed-text"; input = "Earnest Money Deposit exemption for MSME" } | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:11434/api/embeddings" -Method Post -ContentType "application/json" -Body $body
```

RFP Studio’s API still defaults to `EMBEDDING_PROVIDER=fake`. Vector search with Ollama needs a separate embedding HTTP adapter or `EMBEDDING_PROVIDER=http` when implemented.

---

## Run this repo (Windows)

```powershell
# 1) Ollama
& "D:\AI\Ollama\App\ollama.exe" serve
# new terminal:
ollama list

# 2) Database
cd D:\rfp\rfp
docker compose up -d postgres redis

# 3) API  (apps/api/.env already has LLM_PROVIDER=ollama)
pnpm install
pnpm dev:api

# 4) Web
pnpm dev:web
```

Open http://localhost:5173 — upload any RFP (not only ITSM). Ingest reads the **full PDF**, ranks **technical/functional** slices (any domain), and drops commercial/eligibility.

---

## Plug RFP Studio into Ollama (when you are ready)

**1.** Ensure Ollama is running (tray app or `ollama serve`).

**2.** Edit `apps/api/.env` (copy from `.env.example` if needed):

```env
LLM_PROVIDER=ollama

OLLAMA_BASE_URL=http://localhost:11434/v1
OLLAMA_API_KEY=ollama

# Purpose routing (adapter picks model by AI job type)
OLLAMA_PARSE_MODEL=qwen2.5:14b-instruct-q4_K_M
OLLAMA_ASSISTANT_MODEL=qwen2.5:7b-instruct-q4_K_M
OLLAMA_DEFAULT_MODEL=qwen2.5:7b-instruct-q4_K_M
OLLAMA_EMBED_MODEL=nomic-embed-text
```

When `LLM_PROVIDER=ollama`, ingest uses **14B** for extraction, **nomic-embed-text** to rank technical chunks, and **ignores personal cloud API keys** so the local models actually run.

**3.** Restart the API:

```powershell
cd d:\rfp\rfp
pnpm dev:api
```

**4.** Hard-refresh the web app. Try: upload an RFP, **Assess**, **Answer with AI**, **Ask XpediOo**.

### How the adapter routes models

| API `purpose` (examples) | Env model |
|--------------------------|-----------|
| `extract-reqs-chunk`, `extract-rfp-card`, `extract-rfp-document`, `workspace-assess-rfp`, `workspace-draft-requirement`, … | `OLLAMA_PARSE_MODEL` (14B) |
| `xpedioo-assistant` | `OLLAMA_ASSISTANT_MODEL` (7B) |
| Everything else | `OLLAMA_DEFAULT_MODEL` |

Implementation: `apps/api/src/modules/ai/adapters/ollama-llm.provider.ts`.

Until `LLM_PROVIDER=ollama`, the studio keeps using OpenAI / OpenRouter / fake per your existing `.env`.

---

## RFP workflows → what runs locally

| Workflow | Typical model | Notes |
|----------|---------------|--------|
| Multi-file ingest / matrix | **14B** | Slowest step; close other heavy apps |
| Qualify → Assess | **14B** | Fit score + factors |
| Answer → Draft with AI | **14B** or **7B** | 14B if answers must track compliance wording |
| Ask XpediOo | **7B** | Keep replies short; API caps tokens for assistant |
| Rank technical slices of a long PDF | **nomic-embed-text** | In-memory; pgvector still uses fake 384-d embeddings unless you migrate |

Spreadsheet/matrix **rules run first** in code; AI is fallback and chunk extract — good 14B quality matters most on bad sheets.

---

## Troubleshooting

| Problem | What to try |
|---------|-------------|
| `ollama` not found | New shell; or `& "D:\AI\Ollama\App\ollama.exe"` |
| `ollama list` empty | `OLLAMA_MODELS` points at an empty dir; use `%USERPROFILE%\.ollama\models` |
| API connection refused | `ollama serve` or start the tray app |
| `Warning: TT: undefined function: 32` | Harmless pdf.js TrueType noise; ingest mutes it |
| Very slow ingest | Normal on CPU 14B; one job at a time |
| Out of memory | Do not run 14B + another big model; `OLLAMA_NUM_PARALLEL=1` |
| Wrong model name | `ollama list` — names must match `.env` exactly |

---

## Optional: Cursor / VS Code coding assistant

Point an OpenAI-compatible extension (Continue, Cline, etc.) at:

- Base URL: `http://localhost:11434/v1`
- Model: `qwen2.5-coder:7b`

That is **separate** from RFP Studio’s Nest API.

---

## Files in this repo

| File | Role |
|------|------|
| `docs/ollama-local-ai.md` | This guide |
| `apps/api/src/modules/ai/adapters/ollama-llm.provider.ts` | Plug-and-play LLM adapter |
| `apps/api/src/modules/ai/llm-router.service.ts` | Routes when `LLM_PROVIDER=ollama` |
| `apps/api/.env.example` | Commented Ollama variables |