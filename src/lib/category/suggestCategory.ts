import { CATEGORY_AI, ERROR_MESSAGES, EXPENSE_CATEGORIES, INCOME_CATEGORIES, TRANSACTION_TYPES } from "@constants";

import { builtInCategoriesForType, resolveCategoryName } from "@utils/categoryNormalize";
import { categorizeTransaction, formatKnownUpiPayeePromptRules, resolveKnownUpiPayeeCategory } from "@utils/transactionCategorization";

import type { TransactionType } from "@/types";

const INCOME_LIST = builtInCategoriesForType("income");
const EXPENSE_LIST = builtInCategoriesForType("expense");

export interface SuggestCategoryRequest {
  title: string;
  amount?: number;
  typeHint?: TransactionType;
  /** Extra custom category names the model may reuse. */
  existingCategories?: {
    income?: string[];
    expense?: string[];
  };
}

export interface SuggestCategoryResult {
  category: string;
  type: TransactionType;
  confidence: number;
}

export interface SuggestCategoryBatchInput {
  items: SuggestCategoryRequest[];
  existingCategories?: SuggestCategoryRequest["existingCategories"];
}

const GATEWAY_MODELS = [CATEGORY_AI.GATEWAY_MODEL, ...CATEGORY_AI.GATEWAY_MODEL_FALLBACKS] as const;

function resolveGatewayApiKey(): string | null {
  return process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim() || null;
}

function extrasForType(
  type: TransactionType,
  existing?: SuggestCategoryRequest["existingCategories"],
): string[] {
  return type === "income" ? (existing?.income ?? []) : (existing?.expense ?? []);
}

function categoryLists(existing?: SuggestCategoryRequest["existingCategories"]): {
  incomeAll: string[];
  expenseAll: string[];
} {
  const incomeExtras = (existing?.income ?? []).filter(Boolean);
  const expenseExtras = (existing?.expense ?? []).filter(Boolean);
  return {
    incomeAll: [...new Set([...INCOME_LIST, ...incomeExtras])],
    expenseAll: [...new Set([...EXPENSE_LIST, ...expenseExtras])],
  };
}

function itemCacheKey(item: SuggestCategoryRequest): string {
  return `${item.typeHint ?? "any"}|${item.amount ?? ""}|${item.title.trim().toLowerCase()}`;
}

function buildBatchPrompt(
  items: SuggestCategoryRequest[],
  existing?: SuggestCategoryRequest["existingCategories"],
): string {
  const { incomeAll, expenseAll } = categoryLists(existing);
  const lines = items.map((item, index) => {
    const amount =
      item.amount != null && Number.isFinite(item.amount) ? ` amount=${item.amount}` : "";
    const typeHint = item.typeHint ? ` typeHint=${item.typeHint}` : "";
    return `${index}. title=${JSON.stringify(item.title)}${amount}${typeHint}`;
  });

  return [
    "You classify personal-finance transactions for the Budgety app.",
    "Return ONLY valid JSON matching:",
    '{"results":[{"i":0,"category":"string","type":"income"|"expense","confidence":number}]}',
    "Include one result per input index `i`.",
    "",
    "Rules:",
    '- type: "income" for credits/deposits/refunds received; "expense" for spending/payments.',
    "- Prefer an existing category from the lists below when it fits well.",
    "- You MAY invent a short Title Case category (2–4 words max) when none fit.",
    "- confidence: 0 to 1.",
    "- If typeHint is set, prefer that type unless the title clearly indicates otherwise.",
    formatKnownUpiPayeePromptRules(),
    "",
    `Income categories: ${incomeAll.join(", ")}`,
    `Expense categories: ${expenseAll.join(", ")}`,
    "",
    "Transactions:",
    ...lines,
  ].join("\n");
}

function extractJsonPayload(content: string): unknown {
  const trimmed = content.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const objStart = trimmed.indexOf("{");
    const arrStart = trimmed.indexOf("[");
    const start =
      objStart >= 0 && (arrStart < 0 || objStart < arrStart) ? objStart : arrStart;
    const endChar = start === arrStart ? "]" : "}";
    const end = trimmed.lastIndexOf(endChar);
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error(ERROR_MESSAGES.AI_PARSE_INVALID_JSON);
  }
}

function normalizeSuggestion(
  raw: unknown,
  typeHint?: TransactionType,
  existing?: SuggestCategoryRequest["existingCategories"],
): SuggestCategoryResult {
  if (!raw || typeof raw !== "object") {
    throw new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
  }
  const row = raw as Record<string, unknown>;
  const category = String(row.category ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!category) {
    throw new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
  }

  const rawType = String(row.type ?? "").toLowerCase();
  let type: TransactionType =
    rawType === "income" ? "income" : rawType === "expense" ? "expense" : (typeHint ?? "expense");

  if (typeHint === "income" || typeHint === "expense") {
    type = typeHint;
  }

  const confidenceRaw = Number(row.confidence);
  const confidence = Number.isFinite(confidenceRaw) ? Math.min(1, Math.max(0, confidenceRaw)) : 0.5;

  const resolved = resolveCategoryName(type, category, extrasForType(type, existing));

  return {
    category: resolved.category,
    type,
    confidence,
  };
}

function extractBatchRows(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.results)) return obj.results;
    if (Array.isArray(obj.items)) return obj.items;
    if (typeof obj.category === "string") return [raw];
  }
  throw new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
}

function normalizeBatchResults(
  raw: unknown,
  items: SuggestCategoryRequest[],
  existing?: SuggestCategoryRequest["existingCategories"],
): SuggestCategoryResult[] {
  const rows = extractBatchRows(raw);
  const byIndex = new Map<number, unknown>();

  rows.forEach((row, fallbackIndex) => {
    if (row && typeof row === "object" && "i" in (row as Record<string, unknown>)) {
      const idx = Number((row as Record<string, unknown>).i);
      if (Number.isInteger(idx)) {
        byIndex.set(idx, row);
        return;
      }
    }
    if (!byIndex.has(fallbackIndex)) byIndex.set(fallbackIndex, row);
  });

  return items.map((item, index) => {
    const row = byIndex.get(index);
    if (row) {
      try {
        return applyPayeeOverride(normalizeSuggestion(row, item.typeHint, existing), item);
      } catch {
        // Fall through to local rules for this row.
      }
    }
    const local = localSuggestion(item);
    if (local) return local;
    throw new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
  });
}

function gatewayErrorStatus(err: unknown): number | undefined {
  return err instanceof Error ? (err as Error & { status?: number }).status : undefined;
}

async function requestGatewayJson(
  prompt: string,
  apiKey: string,
  model: string,
  jsonObject: boolean,
): Promise<unknown> {
  const response = await fetch(
    `${CATEGORY_AI.GATEWAY_BASE_URL}${CATEGORY_AI.GATEWAY_CHAT_COMPLETIONS_PATH}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        ...(jsonObject ? { response_format: { type: CATEGORY_AI.GATEWAY_JSON_OBJECT } } : {}),
        messages: [
          {
            role: "system",
            content: "You classify personal finance transactions. Reply with JSON only.",
          },
          { role: "user", content: prompt },
        ],
      }),
    },
  );

  if (response.status === 429) {
    throw new Error(ERROR_MESSAGES.AI_RATE_LIMITED);
  }
  if (response.status === 503) {
    throw new Error(ERROR_MESSAGES.AI_UNAVAILABLE);
  }
  if (!response.ok) {
    const err = new Error(
      ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", `HTTP ${response.status}`),
    ) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error(ERROR_MESSAGES.AI_PARSE_EMPTY_RESPONSE);
  }

  return extractJsonPayload(content);
}

async function suggestWithGateway(prompt: string, apiKey: string): Promise<unknown> {
  let lastError: unknown;
  for (const model of GATEWAY_MODELS) {
    try {
      return await requestGatewayJson(prompt, apiKey, model, true);
    } catch (err) {
      lastError = err;
      const status = gatewayErrorStatus(err);
      if (status === 400) {
        try {
          return await requestGatewayJson(prompt, apiKey, model, false);
        } catch (retryErr) {
          lastError = retryErr;
        }
      }
      const retryable =
        status === 400 ||
        status === 404 ||
        (err instanceof Error &&
          (err.message === ERROR_MESSAGES.AI_RATE_LIMITED || err.message === ERROR_MESSAGES.AI_UNAVAILABLE));
      if (!retryable) break;
    }
  }
  if (lastError instanceof Error) throw lastError;
  throw new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", "please try again"));
}

function keywordFallbackSuggestion(title: string, typeHint?: TransactionType): SuggestCategoryResult | null {
  const type: TransactionType = typeHint === TRANSACTION_TYPES.INCOME ? "income" : "expense";
  const other = type === "income" ? INCOME_CATEGORIES.OTHER : EXPENSE_CATEGORIES.OTHER;
  const matched = categorizeTransaction(title, type);
  if (matched && matched.toLowerCase() !== other.toLowerCase()) {
    return {
      category: resolveCategoryName(type, matched).category,
      type,
      confidence: 0.65,
    };
  }
  return null;
}

function localSuggestion(item: SuggestCategoryRequest): SuggestCategoryResult | null {
  const title = item.title.trim();
  const payeeCategory = resolveKnownUpiPayeeCategory(title);
  if (payeeCategory && item.typeHint !== TRANSACTION_TYPES.INCOME) {
    return {
      category: resolveCategoryName(TRANSACTION_TYPES.EXPENSE, payeeCategory).category,
      type: TRANSACTION_TYPES.EXPENSE,
      confidence: 1,
    };
  }
  return keywordFallbackSuggestion(title, item.typeHint);
}

function applyPayeeOverride(suggestion: SuggestCategoryResult, item: SuggestCategoryRequest): SuggestCategoryResult {
  if (suggestion.type === TRANSACTION_TYPES.INCOME) return suggestion;
  const forced = resolveKnownUpiPayeeCategory(item.title);
  if (!forced) return suggestion;
  return {
    ...suggestion,
    category: resolveCategoryName(TRANSACTION_TYPES.EXPENSE, forced).category,
    confidence: 1,
  };
}

function isTransientAiFailure(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : "";
  return (
    msg === ERROR_MESSAGES.AI_RATE_LIMITED ||
    msg === ERROR_MESSAGES.AI_UNAVAILABLE ||
    msg === "AI_REQUEST_TIMEOUT"
  );
}

function chunkItems<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function classifyChunkWithAi(
  items: SuggestCategoryRequest[],
  existing: SuggestCategoryRequest["existingCategories"],
  apiKey: string,
): Promise<SuggestCategoryResult[]> {
  const prompt = buildBatchPrompt(items, existing);
  const raw = await suggestWithGateway(prompt, apiKey);
  return normalizeBatchResults(raw, items, existing);
}

function fallbackOrThrow(items: SuggestCategoryRequest[], err: unknown): SuggestCategoryResult[] {
  const missingKey =
    err instanceof Error &&
    (err.message === ERROR_MESSAGES.AI_API_KEY_MISSING || err.message === ERROR_MESSAGES.AI_GATEWAY_KEY_MISSING);
  if (!isTransientAiFailure(err) && !missingKey) {
    throw err;
  }
  return items.map((item) => {
    const local = localSuggestion(item);
    if (local) return local;
    throw err instanceof Error ? err : new Error(ERROR_MESSAGES.AI_GATEWAY_KEY_MISSING);
  });
}

/**
 * Classify many transactions in as few model calls as possible.
 * Known UPI payees and keyword rules resolve locally; remaining titles are batched.
 */
export async function suggestCategoriesWithAi(
  input: SuggestCategoryBatchInput,
): Promise<SuggestCategoryResult[]> {
  const existing = input.existingCategories;
  const items = input.items.map((item) => ({
    ...item,
    title: String(item.title ?? "").trim(),
  }));

  if (items.length === 0) {
    throw new Error(ERROR_MESSAGES.SUGGEST_CATEGORY_BATCH_EMPTY);
  }
  if (items.some((item) => !item.title)) {
    throw new Error(ERROR_MESSAGES.SUGGEST_CATEGORY_TITLE_REQUIRED);
  }

  const results: Array<SuggestCategoryResult | undefined> = new Array(items.length);
  const unresolved: Array<{ index: number; item: SuggestCategoryRequest }> = [];
  const deduped = new Map<string, SuggestCategoryResult>();

  items.forEach((item, index) => {
    const key = itemCacheKey(item);
    const cached = deduped.get(key);
    if (cached) {
      results[index] = cached;
      return;
    }
    const local = localSuggestion(item);
    if (local) {
      deduped.set(key, local);
      results[index] = local;
      return;
    }
    unresolved.push({ index, item });
  });

  if (unresolved.length === 0) {
    return results as SuggestCategoryResult[];
  }

  const uniqueUnresolved: SuggestCategoryRequest[] = [];
  const seen = new Set<string>();
  for (const { item } of unresolved) {
    const key = itemCacheKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueUnresolved.push(item);
  }

  const apiKey = resolveGatewayApiKey();
  const classified = new Map<string, SuggestCategoryResult>();

  try {
    if (!apiKey) {
      throw new Error(ERROR_MESSAGES.AI_GATEWAY_KEY_MISSING);
    }
    for (const chunk of chunkItems(uniqueUnresolved, CATEGORY_AI.BATCH_CHUNK_SIZE)) {
      const chunkResults = await classifyChunkWithAi(chunk, existing, apiKey);
      chunk.forEach((item, i) => {
        classified.set(itemCacheKey(item), chunkResults[i]!);
      });
    }
  } catch (err) {
    const fallbacks = fallbackOrThrow(uniqueUnresolved, err);
    uniqueUnresolved.forEach((item, i) => {
      classified.set(itemCacheKey(item), fallbacks[i]!);
    });
  }

  for (const { index, item } of unresolved) {
    const value = classified.get(itemCacheKey(item));
    if (!value) {
      throw new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
    }
    results[index] = value;
  }

  return results as SuggestCategoryResult[];
}

/**
 * Suggest a category name + income/expense type from a transaction title.
 * Server-only — uses the batched classifier with a single item.
 */
export async function suggestCategoryWithAi(input: SuggestCategoryRequest): Promise<SuggestCategoryResult> {
  const [result] = await suggestCategoriesWithAi({
    items: [input],
    existingCategories: input.existingCategories,
  });
  if (!result) {
    throw new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_INVALID);
  }
  return result;
}
