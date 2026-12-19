import { ERROR_MESSAGES, STATEMENT_IMPORT } from "@constants";

import {
  buildVertexGenerateUrl,
  getVertexAccessToken,
  isVertexAiConfigured,
  resolveVertexConfig,
} from "./vertexAuth";

export type GeminiJsonResult = unknown;

const DEFAULT_TIMEOUT_MS = 25_000;

/** In-flight dedupe for identical Gemini prompts (suggest-category / assistant). */
const inflight = new Map<string, Promise<GeminiJsonResult>>();

function resolveGoogleApiKey(): string | null {
  return process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim() || null;
}

export function getGeminiApiKey(): string {
  const key = resolveGoogleApiKey();
  if (!key) throw new Error(ERROR_MESSAGES.AI_API_KEY_MISSING);
  return key;
}

export function hasGeminiApiKey(): boolean {
  return Boolean(resolveGoogleApiKey()) || isVertexAiConfigured();
}

export interface GeminiGenerateOptions {
  prompt: string;
  systemInstruction?: string;
  temperature?: number;
  /** Deduplication key; defaults to prompt hash-ish prefix. */
  dedupeKey?: string;
  timeoutMs?: number;
  /** Primary model override (defaults to STATEMENT_IMPORT.GEMINI_MODEL). */
  model?: string;
  /** Fallback models after primary (defaults to STATEMENT_IMPORT.GEMINI_MODEL_FALLBACKS). */
  modelFallbacks?: readonly string[];
  /** When true, ask Gemini for JSON mime type. */
  json?: boolean;
  /** Disable model rotation (single model only). */
  disableFallbacks?: boolean;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableGeminiStatus(status: number): boolean {
  return (STATEMENT_IMPORT.AI_RETRYABLE_HTTP_STATUSES as readonly number[]).includes(status);
}

/** Exported for unit tests — builds ordered model list without duplicates. */
export function resolveGeminiModelChain(primary?: string, fallbacks?: readonly string[]): string[] {
  const head = (primary ?? STATEMENT_IMPORT.GEMINI_MODEL).trim();
  const rest = (fallbacks ?? (STATEMENT_IMPORT.GEMINI_MODEL_FALLBACKS as readonly string[])).filter(
    (m) => m && m !== head,
  );
  return [head, ...rest];
}

function throwForGeminiHttpStatus(status: number): never {
  if (status === 402 || status === 429) {
    throw new Error(ERROR_MESSAGES.AI_RATE_LIMITED);
  }
  if (status === 503) {
    throw new Error(ERROR_MESSAGES.AI_UNAVAILABLE);
  }
  throw new Error(ERROR_MESSAGES.AI_PARSE_FAILED.replace("{message}", `HTTP ${status}`));
}

type AttemptResult =
  | { ok: true; value: GeminiJsonResult }
  | { ok: false; status: number; rotateModel: boolean; abortChain?: boolean };

async function attemptGeminiOnce(
  model: string,
  auth: { kind: "apiKey"; key: string } | { kind: "vertex"; url: string; token: string },
  options: GeminiGenerateOptions,
  signal: AbortSignal,
): Promise<AttemptResult> {
  const url =
    auth.kind === "vertex"
      ? auth.url
      : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const headers: Record<string, string> =
    auth.kind === "vertex"
      ? { "Content-Type": "application/json", Authorization: `Bearer ${auth.token}` }
      : { "Content-Type": "application/json", "x-goog-api-key": auth.key };
  const body: Record<string, unknown> = {
    contents: [{ role: "user", parts: [{ text: options.prompt }] }],
    generationConfig: {
      temperature: options.temperature ?? 0.2,
      ...(options.json !== false ? { responseMimeType: "application/json" } : {}),
    },
  };
  if (options.systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: options.systemInstruction }],
    };
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    await response.text().catch(() => undefined);
    // HTTP 402 (prepayment credits depleted) is project-wide — fail fast instead of rotating models.
    return {
      ok: false,
      status: response.status,
      abortChain: response.status === 402,
      rotateModel: response.status === 429 || response.status === 404 || !isRetryableGeminiStatus(response.status),
    };
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const content = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!content) {
    throw new Error(ERROR_MESSAGES.AI_PARSE_EMPTY_RESPONSE);
  }

  if (options.json === false) {
    return { ok: true, value: content };
  }

  try {
    return { ok: true, value: JSON.parse(content) as GeminiJsonResult };
  } catch {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return { ok: true, value: JSON.parse(content.slice(start, end + 1)) as GeminiJsonResult };
    }
    throw new Error(ERROR_MESSAGES.AI_PARSE_INVALID_JSON);
  }
}

/**
 * Shared Gemini generateContent client with timeout, in-flight dedupe,
 * retries on 503, and model rotation on 429/404.
 * Server-only.
 */
export async function generateGeminiJson(options: GeminiGenerateOptions): Promise<GeminiJsonResult> {
  const vertexConfig = resolveVertexConfig();
  const apiKey = resolveGoogleApiKey();
  if (!vertexConfig && !apiKey) {
    throw new Error(ERROR_MESSAGES.AI_API_KEY_MISSING);
  }
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const models = options.disableFallbacks
    ? [options.model ?? STATEMENT_IMPORT.GEMINI_MODEL]
    : resolveGeminiModelChain(options.model, options.modelFallbacks);
  const dedupeKey = options.dedupeKey ?? `gemini:${models[0]}:${options.prompt.slice(0, 240)}`;

  const existing = inflight.get(dedupeKey);
  if (existing) return existing;

  const job = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let lastStatus = 0;
    let vertexToken: string | null = null;
    if (vertexConfig) {
      try {
        vertexToken = await getVertexAccessToken(vertexConfig);
      } catch {
        vertexToken = null;
      }
    }
    try {
      for (const model of models) {
        const auth =
          vertexConfig && vertexToken
            ? { kind: "vertex" as const, url: buildVertexGenerateUrl(vertexConfig, model), token: vertexToken }
            : apiKey
              ? { kind: "apiKey" as const, key: apiKey }
              : null;
        if (!auth) throw new Error(ERROR_MESSAGES.AI_API_KEY_MISSING);

        const maxAttempts = STATEMENT_IMPORT.AI_RETRY_MAX_ATTEMPTS;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            const result = await attemptGeminiOnce(model, auth, options, controller.signal);
            if (result.ok) return result.value;
            lastStatus = result.status;
            // If Vertex AI API is disabled (403) and an AI Studio key exists, retry on AI Studio.
            if (auth.kind === "vertex" && result.status === 403 && apiKey) {
              vertexToken = null;
              const fallbackRes = await attemptGeminiOnce(
                model,
                { kind: "apiKey", key: apiKey },
                options,
                controller.signal,
              );
              if (fallbackRes.ok) return fallbackRes.value;
              lastStatus = fallbackRes.status;
              if (fallbackRes.abortChain) throwForGeminiHttpStatus(fallbackRes.status);
              if (fallbackRes.rotateModel) break;
              continue;
            }
            if (result.abortChain) {
              throwForGeminiHttpStatus(result.status);
            }
            if (result.rotateModel) break;
            if (attempt >= maxAttempts) break;
            const delay =
              STATEMENT_IMPORT.AI_RETRY_BASE_DELAY_MS * 2 ** (attempt - 1) + Math.floor(Math.random() * 200);
            await sleep(delay);
          } catch (err) {
            if (err instanceof Error && err.name === "AbortError") {
              throw new Error("AI_REQUEST_TIMEOUT", { cause: err });
            }
            throw err;
          }
        }
      }
      throwForGeminiHttpStatus(lastStatus || 500);
    } finally {
      clearTimeout(timer);
      inflight.delete(dedupeKey);
    }
  })();

  inflight.set(dedupeKey, job);
  return job;
}

/** Plain-text Gemini reply (assistant chat). */
export async function generateGeminiText(options: Omit<GeminiGenerateOptions, "json">): Promise<string> {
  const result = await generateGeminiJson({ ...options, json: false });
  return String(result ?? "").trim();
}

/** Generic timeout wrapper for any promise. */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  timeoutCode = "AI_REQUEST_TIMEOUT",
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(timeoutCode)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** In-flight dedupe for identical async work by key. */
export function dedupeAsync<T>(key: string, factory: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const job = factory().finally(() => {
    inflight.delete(key);
  });
  inflight.set(key, job as Promise<GeminiJsonResult>);
  return job;
}

/** Test helper: clear in-flight map between tests. */
export function __resetGeminiInflightForTests(): void {
  inflight.clear();
}
