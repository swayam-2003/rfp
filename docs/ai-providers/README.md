# AI providers: OpenAI vs Ollama (plug-and-play)

All switches live in **`apps/api/.env`**. After any change, **restart the API** (`pnpm dev:api`). No code changes required.

## Quick switch

| Goal | Set in `apps/api/.env` |
|------|------------------------|
| **OpenAI (cloud)** | `LLM_PROVIDER=openai` and `OPENAI_API_KEY=sk-...` |
| **Ollama (local)** | `LLM_PROVIDER=ollama` and run `ollama serve` |

## OpenAI (recommended for full RFP ingest)

```env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-your-key-here
OPENAI_DEFAULT_MODEL=gpt-4.1

# Process every document section (needed for ~300–400 requirements on large PDFs).
# -1 = auto (all chunks for OpenAI)
# 0  = all chunks explicitly
INGEST_EXTRACT_MAX_CHUNKS=0
```

**Pros:** Best coverage on long tenders, no local GPU setup, works for Qualify / Assess / ingest / drafting.  
**Cons:** API usage cost; requires network.

**Verify:** Upload an RFP → parse should climb toward full technical row count (not capped ~146). Use **Debug JSON** and check `extraction.validation_report` and `failed_chunks` (should not list `skipped_*_low_priority_chunks` when max chunks is 0).

## Ollama (local, private)

```env
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434/v1
OLLAMA_PARSE_MODEL=qwen2.5:14b-instruct-q4_K_M
OLLAMA_DEFAULT_MODEL=qwen2.5:7b-instruct-q4_K_M
OLLAMA_ASSISTANT_MODEL=qwen2.5:7b-instruct-q4_K_M

# Keep ingest fast on CPU — only top-scored sections (≈6 reqs/chunk → ~144 rows at 24).
INGEST_EXTRACT_MAX_CHUNKS=24
# or INGEST_EXTRACT_MAX_CHUNKS=-1   # auto → 24 when LLM_PROVIDER=ollama
```

Before starting the API:

```powershell
ollama serve
ollama list
```

If `ollama list` is empty, models are in the wrong folder. Use `%USERPROFILE%\.ollama\models` (do not point `OLLAMA_MODELS` at an empty directory). Pull models:

```powershell
ollama pull qwen2.5:14b-instruct-q4_K_M
ollama pull qwen2.5:7b-instruct-q4_K_M
ollama pull nomic-embed-text
```

More detail: [../ollama-local-ai.md](../ollama-local-ai.md).

## Embeddings (optional, for ranking in classic ingest path)

```env
# Demo / no vectors
EMBEDDING_PROVIDER=fake

# Local
EMBEDDING_PROVIDER=ollama
OLLAMA_EMBED_MODEL=nomic-embed-text
```

The structured **extraction engine** (understand → chunk → extract) uses the **LLM** only; embeddings are optional.

## Ingest chunk limit reference

| `INGEST_EXTRACT_MAX_CHUNKS` | Behavior |
|---------------------------|----------|
| **-1** (default) | Auto: **all chunks** if `LLM_PROVIDER` is OpenAI (or other cloud); **24** if Ollama |
| **0** | All chunks (full document, slow on Ollama) |
| **N > 0** | At most N highest-priority section chunks |

Large PDFs (150+ pages) can produce **60+** chunks (~5.5k chars each). Capping at 24 was why you saw **~146** requirements instead of **~389**.

## Per-user API keys (UI)

Settings → **AI keys** are **optional** and never hijack the server:

| `LLM_PROVIDER` in `.env` | What runs |
|--------------------------|-----------|
| **ollama** | Local Ollama only (personal keys ignored) |
| **openai** (etc.) | Org `.env` API key; personal key applies **only** if provider matches (e.g. your OpenAI key replaces org OpenAI) |
| **fake** | Demo unless you configure a personal cloud key |

If you previously saved **Ollama** under AI keys but switched `.env` to **openai**, clear personal settings (**Clear key** on Settings → AI) or leave them — the API now ignores mismatched providers automatically. **Restart the API** after `.env` changes.

## Run stack

```powershell
docker compose up -d postgres redis
pnpm dev:api
pnpm dev:web
```

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| “Ollama is running but has no models” | Switch to `LLM_PROVIDER=openai` **or** fix `ollama list` / model path |
| Partial outage on Assess | Same — Ollama misconfigured or model missing |
| ~146 requirements only | Raise ingest limit: `INGEST_EXTRACT_MAX_CHUNKS=0` and use OpenAI |
| Ingest very slow on Ollama | Lower `INGEST_EXTRACT_MAX_CHUNKS` or use smaller parse model |