import { NextResponse } from "next/server";

import { API_RATE_LIMIT, CATEGORY_AI, ERROR_MESSAGES } from "@constants";

import { dedupeAsync, withTimeout } from "@/lib/ai/geminiClient";
import { respondJsonOrSse } from "@/lib/api/sse";
import { ensureSuggestedCategoriesForUser } from "@/lib/category/ensureSuggestedCategories";
import {
  suggestCategoriesWithAi,
  type SuggestCategoryRequest,
  type SuggestCategoryResult,
} from "@/lib/category/suggestCategory";
import { checkRateLimit } from "@/lib/rateLimit";
import { requireUserFromRequest, UserAuthError } from "@/lib/userAuth";
import type { TransactionType } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface SuggestCategoryItemBody {
  title?: unknown;
  amount?: unknown;
  typeHint?: unknown;
}

interface SuggestCategoryBody {
  title?: unknown;
  amount?: unknown;
  typeHint?: unknown;
  items?: unknown;
  existingCategories?: {
    income?: unknown;
    expense?: unknown;
  };
}

function jsonError(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

function asStringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .map((v) => String(v ?? "").trim())
    .filter(Boolean)
    .slice(0, CATEGORY_AI.MAX_EXISTING_CATEGORY_NAMES);
}

function parseTypeHint(value: unknown): TransactionType | undefined {
  const typeHintRaw = String(value ?? "").toLowerCase();
  return typeHintRaw === "income" || typeHintRaw === "expense" ? typeHintRaw : undefined;
}

function parseAmount(value: unknown): number | undefined {
  const amountRaw = Number(value);
  return Number.isFinite(amountRaw) ? Math.abs(amountRaw) : undefined;
}

function cacheKey(item: SuggestCategoryRequest): string {
  return `${item.typeHint ?? "any"}|${item.amount ?? ""}|${item.title.toLowerCase()}`;
}

function parseItem(raw: SuggestCategoryItemBody): SuggestCategoryRequest | { error: string } {
  const title = String(raw.title ?? "").trim();
  if (!title) return { error: ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_REQUIRED };
  if (title.length > CATEGORY_AI.MAX_TITLE_CHARS) {
    return { error: ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_TOO_LONG };
  }
  return {
    title,
    amount: parseAmount(raw.amount),
    typeHint: parseTypeHint(raw.typeHint),
  };
}

/** Short-lived in-memory cache for identical suggest-category items on this instance. */
const RESULT_CACHE = new Map<string, { at: number; value: SuggestCategoryResult }>();

function pruneResultCache(now = Date.now()): void {
  for (const [key, cached] of RESULT_CACHE) {
    if (now - cached.at >= CATEGORY_AI.RESULT_CACHE_TTL_MS) RESULT_CACHE.delete(key);
  }
}

function readCache(key: string): SuggestCategoryResult | null {
  const cached = RESULT_CACHE.get(key);
  if (cached && Date.now() - cached.at < CATEGORY_AI.RESULT_CACHE_TTL_MS) {
    return cached.value;
  }
  if (cached) RESULT_CACHE.delete(key);
  return null;
}

async function handleSuggestCategory(request: Request): Promise<NextResponse> {
  try {
    const decoded = await requireUserFromRequest(request);
    pruneResultCache();

    let body: SuggestCategoryBody;
    try {
      body = (await request.json()) as SuggestCategoryBody;
    } catch {
      return jsonError(ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_REQUIRED, 400);
    }

    const batchMode = Array.isArray(body.items);
    let items: SuggestCategoryRequest[];

    if (batchMode) {
      const rawItems = body.items as unknown[];
      if (rawItems.length === 0) {
        return jsonError(ERROR_MESSAGES.SUGGEST_CATEGORY_BATCH_EMPTY, 400);
      }
      if (rawItems.length > CATEGORY_AI.MAX_BATCH_ITEMS) {
        return jsonError(ERROR_MESSAGES.SUGGEST_CATEGORY_BATCH_TOO_LARGE, 400);
      }
      items = [];
      for (const raw of rawItems) {
        const parsed = parseItem((raw ?? {}) as SuggestCategoryItemBody);
        if ("error" in parsed) return jsonError(parsed.error, 400);
        items.push(parsed);
      }
    } else {
      const parsed = parseItem(body);
      if ("error" in parsed) return jsonError(parsed.error, 400);
      items = [parsed];
    }

    const existingCategories = {
      income: asStringList(body.existingCategories?.income),
      expense: asStringList(body.existingCategories?.expense),
    };

    const results: Array<SuggestCategoryResult | undefined> = new Array(items.length);
    const missing: Array<{ index: number; item: SuggestCategoryRequest }> = [];

    items.forEach((item, index) => {
      const hit = readCache(cacheKey(item));
      if (hit) {
        results[index] = hit;
      } else {
        missing.push({ index, item });
      }
    });

    let remainingHeader: string | undefined;

    if (missing.length > 0) {
      const rate = checkRateLimit(`suggest-category:${decoded.uid}`, API_RATE_LIMIT.SUGGEST_CATEGORY);
      if (!rate.allowed) {
        const retrySec = Math.max(1, Math.ceil(rate.retryAfterMs / 1000));
        return jsonError(ERROR_MESSAGES.API_RATE_LIMITED, 429, {
          "Retry-After": String(retrySec),
          "X-RateLimit-Remaining": "0",
        });
      }
      remainingHeader = String(rate.remaining);

      const dedupeKey = `suggest-category-batch:${missing.map(({ item }) => cacheKey(item)).join("||")}`;
      const classified = await dedupeAsync(dedupeKey, () =>
        withTimeout(
          suggestCategoriesWithAi({
            items: missing.map(({ item }) => ({ ...item, existingCategories })),
            existingCategories,
          }),
          CATEGORY_AI.BATCH_TIMEOUT_MS + 5_000,
        ),
      );

      const linked = await ensureSuggestedCategoriesForUser(decoded.uid, classified);
      missing.forEach(({ index, item }, i) => {
        const value = classified[i];
        if (!value) return;
        const next = { ...value, category: linked[i]?.category ?? value.category };
        results[index] = next;
        RESULT_CACHE.set(cacheKey(item), { at: Date.now(), value: next });
      });
    }

    const resolved = results.map((row) => {
      if (row) return row;
      throw new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
    });

    const allCached = missing.length === 0;
    const headers: Record<string, string> = {
      "Cache-Control": "private, max-age=60",
      "X-Budgety-Cache": allCached ? "HIT" : missing.length < items.length ? "PARTIAL" : "MISS",
    };
    if (remainingHeader) headers["X-RateLimit-Remaining"] = remainingHeader;

    if (batchMode) {
      return NextResponse.json({ results: resolved }, { headers });
    }

    return NextResponse.json(resolved[0], { headers });
  } catch (err) {
    if (err instanceof UserAuthError) {
      return jsonError(err.message === "UNAUTHORIZED" ? ERROR_MESSAGES.AUTH_REQUIRED : err.message, err.status);
    }
    const msg = err instanceof Error ? err.message : "";
    if (msg === "AI_REQUEST_TIMEOUT") {
      return jsonError(ERROR_MESSAGES.ASSISTANT_TIMEOUT, 504);
    }
    if (msg === ERROR_MESSAGES.AI_API_KEY_MISSING || msg === ERROR_MESSAGES.AI_GATEWAY_KEY_MISSING) {
      return jsonError(msg, 503);
    }
    if (msg === ERROR_MESSAGES.SUGGEST_CATEGORY_CREATE_FAILED) {
      return jsonError(msg, 500);
    }
    if (msg === ERROR_MESSAGES.AI_RATE_LIMITED || msg === ERROR_MESSAGES.AI_UNAVAILABLE) {
      return jsonError(msg, 503);
    }
    if (
      msg === ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_REQUIRED ||
      msg === ERROR_MESSAGES.SUGGEST_CATEGORY_BATCH_EMPTY
    ) {
      return jsonError(msg, 400);
    }
    const suggestPrefix = ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", "");
    if (msg === ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID || msg.startsWith(suggestPrefix)) {
      return jsonError(msg, 502);
    }
    return jsonError(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", "please try again"), 500);
  }
}

export async function POST(request: Request) {
  return respondJsonOrSse(request, () => handleSuggestCategory(request), "classifying");
}
