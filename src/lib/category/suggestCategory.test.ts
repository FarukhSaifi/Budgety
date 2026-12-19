import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CATEGORY_AI, ERROR_MESSAGES } from "@constants";

import { suggestCategoriesWithAi, suggestCategoryWithAi } from "./suggestCategory";

const fetchMock = vi.fn();

function gatewayOk(payload: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }),
  };
}

function gatewayStatus(status: number) {
  return { ok: false, status, json: async () => ({}) };
}

describe("suggestCategoryWithAi", () => {
  beforeEach(() => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "test-gateway-key");
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("skips the model when keyword rules already match", async () => {
    const result = await suggestCategoryWithAi({ title: "Swiggy Order", amount: 300, typeHint: "expense" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.type).toBe("expense");
    expect(result.category.toLowerCase()).not.toBe("other");
  });

  it("uses the free Vercel AI Gateway model", async () => {
    fetchMock.mockResolvedValue(
      gatewayOk({ results: [{ i: 0, category: "Food", type: "expense", confidence: 0.9 }] }),
    );
    await suggestCategoryWithAi({ title: "ZXQ Mystery Merchant 7781" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, { body: string }];
    expect(url).toBe(`${CATEGORY_AI.GATEWAY_BASE_URL}${CATEGORY_AI.GATEWAY_CHAT_COMPLETIONS_PATH}`);
    expect(JSON.parse(init.body).model).toBe(CATEGORY_AI.GATEWAY_MODEL);
  });

  it("falls back to keyword rules when AI is rate limited", async () => {
    fetchMock.mockResolvedValue(gatewayStatus(429));

    const result = await suggestCategoryWithAi({ title: "Swiggy dinner", amount: 420, typeHint: "expense" });
    expect(result.type).toBe("expense");
    expect(result.category.toLowerCase()).not.toBe("other");
    expect(result.confidence).toBe(0.65);
  });

  it("propagates AI_RATE_LIMITED when no keyword rule matches", async () => {
    fetchMock.mockResolvedValue(gatewayStatus(429));

    await expect(
      suggestCategoryWithAi({ title: "ZXQ Unrecognized Vendor 9912", typeHint: "expense" }),
    ).rejects.toThrow(ERROR_MESSAGES.AI_RATE_LIMITED);
  });
});

describe("suggestCategoriesWithAi", () => {
  beforeEach(() => {
    vi.stubEnv("AI_GATEWAY_API_KEY", "test-gateway-key");
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("classifies unresolved titles in a single model call", async () => {
    fetchMock.mockResolvedValue(
      gatewayOk({
        results: [
          { i: 0, category: "Shopping", type: "expense", confidence: 0.8 },
          { i: 1, category: "Health", type: "expense", confidence: 0.7 },
        ],
      }),
    );

    const results = await suggestCategoriesWithAi({
      items: [
        { title: "ZXQ Unrecognized Vendor 9912", typeHint: "expense" },
        { title: "QWE Unknown Vendor 4411", typeHint: "expense" },
      ],
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(2);
    expect(results[0]?.category).toBe("Shopping");
    expect(results[1]?.category).toBe("Health");
    const prompt = JSON.parse((fetchMock.mock.calls[0]?.[1] as { body: string }).body).messages[1]
      .content as string;
    expect(prompt).toContain("ZXQ Unrecognized Vendor 9912");
    expect(prompt).toContain("QWE Unknown Vendor 4411");
  });

  it("does not send keyword-resolved titles to the model", async () => {
    fetchMock.mockResolvedValue(
      gatewayOk({ results: [{ i: 0, category: "Shopping", type: "expense", confidence: 0.8 }] }),
    );

    const results = await suggestCategoriesWithAi({
      items: [
        { title: "Swiggy Order", typeHint: "expense" },
        { title: "ZXQ Unrecognized Vendor 9912", typeHint: "expense" },
      ],
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const prompt = JSON.parse((fetchMock.mock.calls[0]?.[1] as { body: string }).body).messages[1]
      .content as string;
    expect(prompt).not.toContain("Swiggy Order");
    expect(results[0]?.category.toLowerCase()).not.toBe("other");
    expect(results[1]?.category).toBe("Shopping");
  });
});
