import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_MESSAGES, STATEMENT_IMPORT } from "@constants";

import {
  __resetGeminiInflightForTests,
  generateGeminiJson,
  resolveGeminiModelChain,
} from "./geminiClient";

function geminiOkBody(payload: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }],
    }),
    text: async () => "",
  };
}

function geminiHttpError(status: number) {
  return {
    ok: false,
    status,
    json: async () => ({}),
    text: async () => "provider-error",
  };
}

describe("resolveGeminiModelChain", () => {
  it("uses STATEMENT_IMPORT defaults and drops duplicate primary from fallbacks", () => {
    const chain = resolveGeminiModelChain();
    expect(chain[0]).toBe(STATEMENT_IMPORT.GEMINI_MODEL);
    expect(new Set(chain).size).toBe(chain.length);
    expect(chain.slice(1)).toEqual([...STATEMENT_IMPORT.GEMINI_MODEL_FALLBACKS]);
  });

  it("honors primary override and custom fallbacks without duplicates", () => {
    expect(resolveGeminiModelChain("model-a", ["model-a", "model-b", "model-c"])).toEqual([
      "model-a",
      "model-b",
      "model-c",
    ]);
  });
});

describe("generateGeminiJson", () => {
  const prevGoogle = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const prevGemini = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    __resetGeminiInflightForTests();
    process.env.GEMINI_API_KEY = "test-gemini-key";
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    __resetGeminiInflightForTests();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    if (prevGoogle === undefined) delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    else process.env.GOOGLE_GENERATIVE_AI_API_KEY = prevGoogle;
    if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGemini;
  });

  it("rotates to fallback model after HTTP 429", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(geminiHttpError(429) as Response)
      .mockResolvedValueOnce(geminiOkBody({ category: "Food" }) as Response);

    const result = await generateGeminiJson({
      prompt: "categorize coffee",
      dedupeKey: "test-429-rotate",
      model: "primary-model",
      modelFallbacks: ["fallback-model"],
    });

    expect(result).toEqual({ category: "Food" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstUrl = String(fetchMock.mock.calls[0]?.[0]);
    const secondUrl = String(fetchMock.mock.calls[1]?.[0]);
    expect(firstUrl).toContain("/models/primary-model:generateContent");
    expect(secondUrl).toContain("/models/fallback-model:generateContent");
  });

  it("retries same model on HTTP 503 then succeeds", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(geminiHttpError(503) as Response)
      .mockResolvedValueOnce(geminiOkBody({ category: "Transport" }) as Response);

    const pending = generateGeminiJson({
      prompt: "categorize uber",
      dedupeKey: "test-503-retry",
      model: "solo-model",
      disableFallbacks: true,
    });

    await vi.advanceTimersByTimeAsync(STATEMENT_IMPORT.AI_RETRY_BASE_DELAY_MS + 250);
    const result = await pending;

    expect(result).toEqual({ category: "Transport" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain("/models/solo-model:generateContent");
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain("/models/solo-model:generateContent");
  });

  it("throws AI_RATE_LIMITED when every model returns 429", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock
      .mockResolvedValueOnce(geminiHttpError(429) as Response)
      .mockResolvedValueOnce(geminiHttpError(429) as Response);

    await expect(
      generateGeminiJson({
        prompt: "over quota",
        dedupeKey: "test-429-exhaust",
        model: "a",
        modelFallbacks: ["b"],
      }),
    ).rejects.toThrow(ERROR_MESSAGES.AI_RATE_LIMITED);
  });

  it("fails fast without rotating models on HTTP 402", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(geminiHttpError(402) as Response);

    await expect(
      generateGeminiJson({
        prompt: "credits depleted",
        dedupeKey: "test-402-abort",
        model: "a",
        modelFallbacks: ["b", "c"],
      }),
    ).rejects.toThrow(ERROR_MESSAGES.AI_RATE_LIMITED);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
