import { NextResponse } from "next/server";

import { API_RATE_LIMIT, CATEGORY_AI, ERROR_MESSAGES } from "@constants";

import { dedupeAsync, withTimeout } from "@/lib/ai/geminiClient";
import { suggestCategoryWithAi, type SuggestCategoryResult } from "@/lib/category/suggestCategory";
import { checkRateLimit } from "@/lib/rateLimit";
import { requireUserFromRequest, UserAuthError } from "@/lib/userAuth";
import type { TransactionType } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 30;

interface SuggestCategoryBody {
  title?: unknown;
  amount?: unknown;
  typeHint?: unknown;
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

function cacheKey(title: string, amount: number | undefined, typeHint: string | undefined): string {
  return `${typeHint ?? "any"}|${amount ?? ""}|${title.toLowerCase()}`;
}

/** Short-lived in-memory cache for identical suggest-category requests on this instance. */
const RESULT_CACHE = new Map<string, { at: number; value: SuggestCategoryResult }>();

export async function POST(request: Request) {
  try {
    const decoded = await requireUserFromRequest(request);

    const rate = checkRateLimit(`suggest-category:${decoded.uid}`, API_RATE_LIMIT.SUGGEST_CATEGORY);
    if (!rate.allowed) {
      const retrySec = Math.max(1, Math.ceil(rate.retryAfterMs / 1000));
      return jsonError(ERROR_MESSAGES.API_RATE_LIMITED, 429, {
        "Retry-After": String(retrySec),
        "X-RateLimit-Remaining": "0",
      });
    }

    let body: SuggestCategoryBody;
    try {
      body = (await request.json()) as SuggestCategoryBody;
    } catch {
      return jsonError(ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_REQUIRED, 400);
    }

    const title = String(body.title ?? "").trim();
    if (!title) {
      return jsonError(ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_REQUIRED, 400);
    }
    if (title.length > CATEGORY_AI.MAX_TITLE_CHARS) {
      return jsonError(ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_TOO_LONG, 400);
    }

    const amountRaw = Number(body.amount);
    const amount = Number.isFinite(amountRaw) ? Math.abs(amountRaw) : undefined;

    const typeHintRaw = String(body.typeHint ?? "").toLowerCase();
    const typeHint: TransactionType | undefined =
      typeHintRaw === "income" || typeHintRaw === "expense" ? typeHintRaw : undefined;

    const key = cacheKey(title, amount, typeHint);
    const cached = RESULT_CACHE.get(key);
    if (cached && Date.now() - cached.at < CATEGORY_AI.RESULT_CACHE_TTL_MS) {
      return NextResponse.json(cached.value, {
        headers: {
          "Cache-Control": "private, max-age=60",
          "X-Budgety-Cache": "HIT",
          "X-RateLimit-Remaining": String(rate.remaining),
        },
      });
    }

    const existingCategories = {
      income: asStringList(body.existingCategories?.income),
      expense: asStringList(body.existingCategories?.expense),
    };

    const result: SuggestCategoryResult = await dedupeAsync(key, () =>
      withTimeout(
        suggestCategoryWithAi({
          title,
          amount,
          typeHint,
          existingCategories,
        }),
      ),
    );

    RESULT_CACHE.set(key, { at: Date.now(), value: result });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "private, max-age=60",
        "X-Budgety-Cache": "MISS",
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    });
  } catch (err) {
    if (err instanceof UserAuthError) {
      return jsonError(err.message === "UNAUTHORIZED" ? ERROR_MESSAGES.AUTH_REQUIRED : err.message, err.status);
    }
    const msg = err instanceof Error ? err.message : "";
    if (msg === "AI_REQUEST_TIMEOUT") {
      return jsonError(ERROR_MESSAGES.ASSISTANT_TIMEOUT, 504);
    }
    if (msg === ERROR_MESSAGES.AI_API_KEY_MISSING) {
      return jsonError(msg, 503);
    }
    if (msg === ERROR_MESSAGES.AI_RATE_LIMITED || msg === ERROR_MESSAGES.AI_UNAVAILABLE) {
      return jsonError(msg, 503);
    }
    if (msg === ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_REQUIRED) {
      return jsonError(msg, 400);
    }
    const suggestPrefix = ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", "");
    if (msg === ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID || msg.startsWith(suggestPrefix)) {
      return jsonError(msg, 502);
    }
    // Never forward unexpected Error.message (may embed upstream bodies).
    return jsonError(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", "please try again"), 500);
  }
}
