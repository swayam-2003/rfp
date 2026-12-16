# Local AI with Ollama (RFP Studio)

Guide for **offline models** on Windows: chat, **RFP ingest / parsing**, and (manual) embeddings.  
RFP Studio ships an **Ollama adapter** in the API — it is **not enabled until you set** `LLM_PROVIDER=ollama`.

---

## Your install layout

| Item | Path / value |
|------|----------------|
| Ollama app | `D:\AI\Ollama\App` |
| Model files (`OLLAMA_MODELS`) | `D:\AI\Ollama\models` |
| API (OpenAI-compatible) | `http://localhost:11434/v1` |

After changing `OLLAMA_MODELS`, open a **new** PowerShell window so the variable is picked up.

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
```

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
| Knowledge retrieval | **nomic-embed-text** | Not auto-wired yet |

Spreadsheet/matrix **rules run first** in code; AI is fallback and chunk extract — good 14B quality matters most on bad sheets.

---

## Troubleshooting

| Problem | What to try |
|---------|-------------|
| `ollama` not found | New shell; or `D:\AI\Ollama\App\ollama.exe` |
| API connection refused | Start Ollama from the tray |
| Very slow ingest | Normal on CPU; use 14B only for ingest; 7B for chat |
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