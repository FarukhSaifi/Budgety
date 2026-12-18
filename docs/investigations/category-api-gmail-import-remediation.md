# Investigation & remediation: Category API, Gmail sync, and import pipeline

**Date:** 2026-12-18  
**Scope:** `POST /api/suggest-category`, Gemini burst-load 502s, Gmail sync → Review → streaming import fragility  
**Status:** Investigation complete; remediation planned (not yet implemented in this document)

---

## 1. Executive summary

Local Category API failures are **intermittent HTTP 502** on `POST /api/suggest-category` during statement/import enrichment. Auth and Firebase Admin are healthy (many 200s). Failures cluster under **concurrency 4** Gemini calls with a **single model** and **no fallbacks/retries**, unlike statement AI parse. Broader pipeline risks include Gmail OAuth ESM/`jose` on older production deploys, sync burst concurrency, and import/AI coupling under quota pressure.

---

## 2. Category API — findings

### 2.1 Endpoint

| Item | Detail |
|------|--------|
| Path | `/api/suggest-category` |
| Method | `POST` |
| Auth | Firebase ID token via `requireUserFromRequest` |
| Handler | `src/app/api/suggest-category/route.ts` |
| Core logic | `src/lib/category/suggestCategory.ts` |
| Gemini client | `src/lib/ai/geminiClient.ts` |
| Clients | `requestCategorySuggestion` → `CategoryPicker`, `enrichStagingCategoriesWithAi` |

There is **no** `/api/categories` CRUD route; category catalogs live in Firestore + Redux.

### 2.2 Observed failure

- **Local `npm run dev`:** intermittent `POST /api/suggest-category` → **502** (~99–338ms) amid successful **200**s (~730–1012ms).
- Failures often appear in **batches of 4**, matching `CONCURRENCY = 4` in `src/utils/enrichStagingCategories.ts`.
- Client/API message: `AI could not suggest a category: please try again` (`ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED`).
- Not 401/503 auth-misconfig in observed local logs.

### 2.3 Failure path (code)

1. `generateGeminiJson` (`geminiClient.ts`) — non-OK Gemini HTTP, empty candidates, or bad JSON; provider body **not** forwarded.
2. `suggestWithGoogle` (`suggestCategory.ts` ~127–142) — wraps most errors as generic `AI_SUGGEST_CATEGORY_FAILED`.
3. Route maps that to **502**.

### 2.4 Likely root cause

**Gemini quota/capacity or model errors under burst load**, remapped to 502.

Evidence:

- Fast 502 vs slower 200 → provider reject (429/404/503), not client timeout.
- Single model: `STATEMENT_IMPORT.GEMINI_MODEL` (`gemini-3.1-flash-lite`); **no** `GEMINI_MODEL_FALLBACKS` rotation.
- Statement parse (`aiParse.ts`) **does** rotate on 429/404/503 via `GEMINI_MODEL_FALLBACKS` and concurrency=1 for chunks — category suggest does not.

### 2.5 Related production note

Historical Vercel errors: `firebase-admin` / `jose` **ERR_REQUIRE_ESM** on Admin-backed routes (including suggest-category). That is a **module load / auth** class of failure (500/crash), distinct from local **502 AI**. Local `jose@4.15.9` pin mitigates; confirm production deploy includes it.

---

## 3. Broader Gmail sync / import pipeline — fragility map

| Area | Current behavior | Fragility |
|------|------------------|-----------|
| Gmail connect | Needs Firebase Admin + OAuth | Prod jose ESM if undeployed; redirect URI env |
| Sync concurrency | `SYNC_MESSAGE_CONCURRENCY: 4` | Parallel message parse + AI can amplify Gemini pressure |
| Alert parse | Regex → AI fallback | AI path shares same Gemini client/model pool |
| Category enrich | Up to 40 unique titles, concurrency **4** | Primary observed 502 amplifier |
| Near-dupe AI | Second Gemini pass after hard dedupe | Additional quota contention after sync |
| PDF unlock + chunked parse | Model fallbacks exist in `aiParse` | Suggest-category still unguarded |
| Streaming import | Batched writes, resume, no-miss | Healthy; must not auto-call suggest during import write |
| Review-only staging | Auto-sync does not bulk-write ledger | Correct; AI enrich still fires on stage |

---

## 4. Remediation plan

### Phase A — Category suggest resilience (highest priority)

1. **Reuse statement model fallbacks** in `generateGeminiJson` or a thin wrapper used by `suggestWithGoogle`:
   - Try `GEMINI_MODEL`, then `GEMINI_MODEL_FALLBACKS` on HTTP **429 / 404 / 503**.
   - Short exponential backoff (e.g. 250ms → 1s) before rotate; cap total attempts.
2. **Classify errors** for the route:
   - Rate limit / unavailable → **503** + stable codes (`AI_RATE_LIMITED` / `AI_UNAVAILABLE`) for client retry UX.
   - Keep generic message; do not leak provider bodies.
3. **Throttle import enrichment**:
   - Lower `CONCURRENCY` from 4 → **1 or 2** (constant in `@constants`).
   - Optional: stagger delay between unique-title suggests; respect `MAX_UNIQUE_SUGGESTS`.
4. **Client resilience** (`suggestCategoryClient` / enrich):
   - Retry once on 503 with backoff; on final failure leave category as Other / rule result — **do not block Import**.
5. **Optional:** share in-flight dedupe already in `geminiClient`; ensure enrich uses stable `dedupeKey` per title+type.

### Phase B — Shared Gemini client hardening

1. Centralize **status → retry/rotate** in `geminiClient.ts` so suggest-category, assistant, near-dupe, and parse all benefit.
2. Emit internal structured logs (status, model, attempt) **server-only** — never to API clients.
3. Document env: `GOOGLE_GENERATIVE_AI_API_KEY` / `GEMINI_API_KEY`; OpenAI as secondary path only.

### Phase C — Sync / import coupling

1. Avoid stacking sync AI + category enrich + near-dupe in the same burst window; serialize or queue AI jobs if needed.
2. Keep **hard dedupe before stage**; never import exact duplicates (already hardened).
3. Confirm production deploy of **jose@4** + `serverExternalPackages` for Admin routes.
4. Preserve Review-only path: no `addTransactionsBulk` from auto-sync.

### Phase D — Verification

1. Local: import a large staging set; watch suggest-category — expect fewer 502s, graceful degradation.
2. Force 429 simulation if possible; confirm fallback model used.
3. Re-run `scripts/gmail-money-sync-e2e.mts` and a manual sync → Review → Import smoke.
4. After deploy: Vercel logs for `/api/suggest-category` — no jose ESM; 502 rate down.

---

## 5. Non-goals (this remediation)

- Redesigning category taxonomy UX (see design-system plan).
- Replacing Gemini with another primary provider (OpenAI remains fallback when Google key absent).
- Editing the Gmail money sync plan file.

---

## 6. Implementation order (when coding starts)

1. `geminiClient` retry + model rotation  
2. `suggestCategory` / route status codes  
3. `enrichStagingCategories` concurrency constant  
4. Client retry / soft-fail  
5. Deploy + observe  

**Owner files (expected):**  
`src/lib/ai/geminiClient.ts`, `src/lib/category/suggestCategory.ts`, `src/app/api/suggest-category/route.ts`, `src/utils/enrichStagingCategories.ts`, `src/constants/index.ts` (`STATEMENT_IMPORT`).

---

## 7. AI model recommendation (accuracy-first, burst-aware)

**Goal:** Maximum categorization and parse accuracy while surviving quota/capacity under import concurrency.  
**Constraint:** Report/plan only — no application code changes in this pass. Do not edit the Gmail money sync plan file.

### 7.1 Current usage

| Constant | Value | Used by |
|----------|--------|---------|
| `STATEMENT_IMPORT.GEMINI_MODEL` | `gemini-3.1-flash-lite` | Suggest-category, statement AI parse, shared `geminiClient` |
| `STATEMENT_IMPORT.GEMINI_MODEL_FALLBACKS` | `gemini-flash-latest`, `gemini-3.6-flash`, `gemini-3.5-flash` | **Statement `aiParse` only** (not suggest-category today) |
| `STATEMENT_IMPORT.OPENAI_MODEL` | `gpt-4o-mini` | Suggest-category / parse when Google key absent |

Comment in constants notes `gemini-2.5-flash` is blocked for many new API keys — avoid relying on 2.5 as primary.

### 7.2 Workload profiles

| Workload | Volume | Accuracy need | Latency/cost pressure |
|----------|--------|---------------|------------------------|
| **Transaction categorization** (`/api/suggest-category`, enrich) | High burst (×4 concurrent) | **Highest** — wrong category pollutes budgets/reports | High |
| **Merchant / alert AI fallback** (`emailAlertParser` → AI) | Medium (sync messages) | High — merchant + mode cues | Medium-high |
| **Statement chunk parse** (`aiParse` / chunkedParse) | Medium (pages/chunks) | High structured extract | Medium (already concurrency 1 + fallbacks) |
| **Near-duplicate flagging** | Lower | Medium (flag only) | Prefer cheap/fast |
| **Data filtering / money-vs-junk cues** | Prefer regex first | Rules > model; AI only when money cues exist | Keep AI off hot path when possible |

### 7.3 Provider comparison (Budgety context)

| Option | Accuracy (cat / parse) | Latency | Cost | Burst / quota | Fit for Budgety |
|--------|------------------------|---------|------|---------------|-----------------|
| **Gemini Flash-Lite** (`3.1-flash-lite`, `3.5-flash-lite`) | Good for extract; weaker on ambiguous merchants | Best | Lowest | Best throughput | Ideal **volume** primary / fallback |
| **Gemini Flash** (`3.5` / `3.6` / `3.7` / **`3.8-flash`**) | Stronger judgment for categories & messy alerts | Good | Low-mid | Good; rotate on 429 | Ideal **accuracy** primary for categorize |
| **Gemini Pro** (`3.1-pro-preview`) | Highest reasoning | Slower, pricier | High | Worse under burst | Overkill for single-tx JSON; skip as default |
| **OpenAI `gpt-4o-mini`** | Strong structured JSON & labels | Good | Low-mid | Separate quota pool | Best **cross-vendor** fallback |
| **OpenAI `gpt-4o`** | Slightly better | Slower/costlier | Higher | Same OpenAI limits | Marginal gain vs mini for this task |
| **Anthropic Claude** (Haiku/Sonnet) | Excellent labeling | Good | Mid-high | New vendor + SDK | Defer — new integration cost; optional later |
| **Open / self-host** (Llama, etc.) | Variable | Ops + cold start on Vercel | Infra | Not burst-friendly serverless | **Not recommended** for this app |

**Decision:** Stay on **Google Gemini as primary** (already wired, JSON mime, keys in env). Use **OpenAI `gpt-4o-mini` as secondary provider** when Google exhausts or key missing. Do **not** require Anthropic or self-hosted models for v1 remediation.

### 7.4 Concrete selection

#### A. Suggest-category route (maximum categorization accuracy)

| Role | Model ID | Rationale |
|------|----------|-----------|
| **Primary** | `gemini-3.8-flash` | Most capable Flash tier for taxonomy / ambiguous titles; still fast enough for interactive picker |
| **Fallback 1** | `gemini-3.5-flash` | Stable Flash alternate if 3.8 unavailable/404 |
| **Fallback 2** | `gemini-3.1-flash-lite` | Throughput / quota relief under 429 |
| **Fallback 3** | `gemini-flash-latest` | Moving pointer; absorbs Google renames |
| **Provider fallback** | OpenAI `gpt-4o-mini` | Separate quota; solid JSON category labels |

**Suggested constant shape (when implementing):** e.g. `CATEGORY_AI.PRIMARY_MODEL` + `CATEGORY_AI.MODEL_FALLBACKS` distinct from statement-lite primary, so categorize can prefer accuracy while parse keeps volume-first.

#### B. Email alert / merchant AI fallback parsing

| Role | Model ID | Rationale |
|------|----------|-----------|
| **Primary** | `gemini-3.1-flash-lite` | High sync volume; regex-first already; AI is fallback |
| **Fallback 1** | `gemini-3.8-flash` (or `3.5-flash`) | Upgrade accuracy when lite fails or returns weak merchants |
| **Fallback 2** | `gemini-flash-latest` | Alias safety |
| **Provider fallback** | OpenAI `gpt-4o-mini` | Same as above |

Keep **regex / known UPI overrides / Smart Rules before AI**. Model only when money cues exist but structured fields are incomplete.

#### C. Statement chunk parse & near-dupe

- Align with **shared Gemini client** rotation: start `3.1-flash-lite` → Flash fallbacks → optional OpenAI for parse if already supported.
- Near-dupe: **lite-only** chain (flagging, not ledger mutation).

### 7.5 Fallback chain (operational)

```
suggest-category:
  gemini-3.8-flash
  → gemini-3.5-flash          (on 404 / unsupported)
  → gemini-3.1-flash-lite    (on 429 / 503)
  → gemini-flash-latest      (on 429 / 503 / 404)
  → openai gpt-4o-mini       (if OPENAI_API_KEY set; Google exhausted or missing)

email alert AI fallback:
  gemini-3.1-flash-lite
  → gemini-3.8-flash (or 3.5-flash)
  → gemini-flash-latest
  → openai gpt-4o-mini
```

**Retry policy (both):** on 429/503, short backoff then next model; on 404, skip to next model immediately; cap total attempts (e.g. 3–4 Gemini + 1 OpenAI). Soft-fail category enrich to Other/rules — never block Import.

### 7.6 Accuracy vs cost tradeoff (chosen stance)

- **Categorization** biases **accuracy** (3.8 Flash primary): fewer wrong budgets beats saving millicents per call.
- **Alert AI fallback** biases **volume** (lite primary) with **accuracy upgrade on failure**.
- Lower enrich concurrency (Phase A) multiplies effective accuracy by reducing 429-driven empty/failed suggests.

### 7.7 What not to do

- Do not pin only `gemini-3.1-flash-lite` for suggest-category without fallbacks (current failure mode).
- Do not use Pro models for every row under import burst.
- Do not add Anthropic/open models until Gemini+OpenAI fallback chain is stable in production.
