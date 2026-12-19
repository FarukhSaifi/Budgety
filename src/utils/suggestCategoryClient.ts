import { CATEGORY_AI, ERROR_MESSAGES } from "@constants";

import { StreamApiError, readApiJsonOrSse, streamApiHeaders } from "@/lib/api/sse";
import { authedFetch } from "@/lib/authedApiClient";
import type { TransactionType } from "@/types";

export interface SuggestCategoryResponse {
  category: string;
  type: TransactionType;
  confidence: number;
}

export interface SuggestCategoryClientInput {
  title: string;
  amount?: number;
  typeHint?: TransactionType;
  existingCategories?: {
    income?: string[];
    expense?: string[];
  };
}

export type SuggestCategoryClientResult =
  | { ok: true; data: SuggestCategoryResponse }
  | { ok: false; status: number; error: string; unavailable?: boolean };

export type SuggestCategoryBatchClientResult =
  | { ok: true; data: SuggestCategoryResponse[] }
  | { ok: false; status: number; error: string; unavailable?: boolean };

function parseSuggestion(
  payload: { category?: string; type?: string; confidence?: number },
  typeHint?: TransactionType,
): SuggestCategoryResponse | null {
  const type: TransactionType =
    payload.type === "income" || payload.type === "expense" ? payload.type : (typeHint ?? "expense");
  const category = String(payload.category ?? "").trim();
  if (!category) return null;
  return {
    category,
    type,
    confidence: typeof payload.confidence === "number" ? payload.confidence : 0.5,
  };
}

function failResult(status: number, error: string): SuggestCategoryBatchClientResult {
  return {
    ok: false,
    status,
    error,
    unavailable: status === 503 || status === 429,
  };
}

/**
 * Batch helper for `POST /api/suggest-category`.
 * Import enrich and other multi-row flows should use this instead of per-row calls.
 */
export async function requestCategorySuggestions(
  items: SuggestCategoryClientInput[],
  existingCategories?: SuggestCategoryClientInput["existingCategories"],
): Promise<SuggestCategoryBatchClientResult> {
  const normalized = items
    .map((item) => ({
      title: String(item.title ?? "").trim(),
      amount: item.amount,
      typeHint: item.typeHint,
    }))
    .filter((item) => item.title);

  if (normalized.length === 0) {
    return failResult(400, ERROR_MESSAGES.SUGGEST_CATEGORY_BATCH_EMPTY);
  }

  const results: SuggestCategoryResponse[] = [];

  try {
    for (let i = 0; i < normalized.length; i += CATEGORY_AI.MAX_BATCH_ITEMS) {
      const chunk = normalized.slice(i, i + CATEGORY_AI.MAX_BATCH_ITEMS);
      const res = await authedFetch("/api/suggest-category", {
        method: "POST",
        headers: streamApiHeaders(),
        body: JSON.stringify({
          items: chunk,
          existingCategories,
        }),
      });

      let payload: {
        results?: Array<{ category?: string; type?: string; confidence?: number }>;
        error?: string;
      } = {};
      try {
        payload = await readApiJsonOrSse(res);
      } catch (err) {
        if (err instanceof StreamApiError) {
          return failResult(
            err.status,
            err.message || ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", `HTTP ${err.status}`),
          );
        }
        payload = {};
      }

      if (!res.ok) {
        return failResult(
          res.status,
          payload.error || ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", `HTTP ${res.status}`),
        );
      }

      const rows = Array.isArray(payload.results) ? payload.results : [];
      if (rows.length !== chunk.length) {
        return failResult(502, ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
      }

      for (let j = 0; j < chunk.length; j += 1) {
        const parsed = parseSuggestion(rows[j] ?? {}, chunk[j]?.typeHint);
        if (!parsed) {
          return failResult(502, ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
        }
        results.push(parsed);
      }
    }

    return { ok: true, data: results };
  } catch (err) {
    return failResult(
      0,
      err instanceof Error ? err.message : ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", "network"),
    );
  }
}

/**
 * Client helper for a single `POST /api/suggest-category` (batch of one).
 * Returns a structured result so UI can fall back to manual create.
 */
export async function requestCategorySuggestion(
  input: SuggestCategoryClientInput,
): Promise<SuggestCategoryClientResult> {
  const title = String(input.title ?? "").trim();
  if (!title) {
    return { ok: false, status: 400, error: ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_REQUIRED };
  }

  const batch = await requestCategorySuggestions([input], input.existingCategories);
  if (!batch.ok) return batch;
  const first = batch.data[0];
  if (!first) {
    return { ok: false, status: 502, error: ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID };
  }
  return { ok: true, data: first };
}
