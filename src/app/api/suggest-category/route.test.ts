import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_MESSAGES } from "@constants";

vi.mock("@/lib/userAuth", () => ({
  UserAuthError: class UserAuthError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.name = "UserAuthError";
      this.status = status;
    }
  },
  requireUserFromRequest: vi.fn(),
}));

vi.mock("@/lib/category/suggestCategory", () => ({
  suggestCategoriesWithAi: vi.fn(),
}));

vi.mock("@/lib/category/ensureSuggestedCategories", () => ({
  ensureSuggestedCategoriesForUser: vi.fn(async (_userId: string, suggestions: Array<{ category: string; type: string }>) =>
    suggestions.map((row) => ({ ...row, created: false })),
  ),
}));

vi.mock("@/lib/ai/geminiClient", async () => {
  const actual = await vi.importActual<typeof import("@/lib/ai/geminiClient")>("@/lib/ai/geminiClient");
  return {
    ...actual,
    withTimeout: <T>(promise: Promise<T>) => promise,
    dedupeAsync: <T>(_key: string, factory: () => Promise<T>) => factory(),
  };
});

const checkRateLimit = vi.fn();
vi.mock("@/lib/rateLimit", () => ({
  checkRateLimit: (...args: unknown[]) => checkRateLimit(...args),
  __resetRateLimitForTests: () => undefined,
}));

import { ensureSuggestedCategoriesForUser } from "@/lib/category/ensureSuggestedCategories";
import { suggestCategoriesWithAi } from "@/lib/category/suggestCategory";
import { requireUserFromRequest, UserAuthError } from "@/lib/userAuth";

import { POST } from "./route";

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/suggest-category", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer test-token" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/suggest-category", () => {
  beforeEach(() => {
    vi.mocked(requireUserFromRequest).mockResolvedValue({ uid: "user-1" } as never);
    vi.mocked(suggestCategoriesWithAi).mockReset();
    vi.mocked(ensureSuggestedCategoriesForUser).mockClear();
    checkRateLimit.mockReturnValue({ allowed: true, remaining: 29, retryAfterMs: 0 });
  });

  it("returns 429 when rate limited", async () => {
    checkRateLimit.mockReturnValue({ allowed: false, remaining: 0, retryAfterMs: 3000 });
    const res = await POST(jsonRequest({ title: "Rate Limited Merchant" }));
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.API_RATE_LIMITED);
  });

  it("returns category suggestion on success", async () => {
    vi.mocked(suggestCategoriesWithAi).mockResolvedValue([
      {
        category: "Food",
        confidence: 0.9,
        type: "expense",
      },
    ]);
    const res = await POST(jsonRequest({ title: "Success Merchant", amount: 250 }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.category).toBe("Food");
    expect(res.headers.get("X-RateLimit-Remaining")).toBe("29");
    expect(ensureSuggestedCategoriesForUser).toHaveBeenCalledWith("user-1", [
      { category: "Food", confidence: 0.9, type: "expense" },
    ]);
  });

  it("creates a missing suggested category for the authenticated user", async () => {
    vi.mocked(suggestCategoriesWithAi).mockResolvedValue([
      { category: "Pet Care", confidence: 0.88, type: "expense" },
    ]);
    vi.mocked(ensureSuggestedCategoriesForUser).mockResolvedValue([
      { category: "Pet Care", type: "expense", created: true },
    ]);
    const res = await POST(jsonRequest({ title: "City Vet Clinic", amount: 900, typeHint: "expense" }));
    expect(res.status).toBe(200);
    expect((await res.json()).category).toBe("Pet Care");
    expect(ensureSuggestedCategoriesForUser).toHaveBeenCalledWith(
      "user-1",
      [{ category: "Pet Care", confidence: 0.88, type: "expense" }],
    );
  });

  it("returns batched results for items[]", async () => {
    vi.mocked(suggestCategoriesWithAi).mockResolvedValue([
      { category: "Food", confidence: 0.9, type: "expense" },
      { category: "Transport", confidence: 0.8, type: "expense" },
    ]);
    const res = await POST(
      jsonRequest({
        items: [
          { title: "Batch Merchant A", amount: 250, typeHint: "expense" },
          { title: "Batch Merchant B", amount: 120, typeHint: "expense" },
        ],
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.results).toHaveLength(2);
    expect(body.results[0].category).toBe("Food");
    expect(body.results[1].category).toBe("Transport");
    expect(suggestCategoriesWithAi).toHaveBeenCalledTimes(1);
  });

  it("returns 400 for an empty batch", async () => {
    const res = await POST(jsonRequest({ items: [] }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.SUGGEST_CATEGORY_BATCH_EMPTY);
  });

  it("returns 503 for AI_RATE_LIMITED", async () => {
    vi.mocked(suggestCategoriesWithAi).mockRejectedValue(new Error(ERROR_MESSAGES.AI_RATE_LIMITED));

    const res = await POST(jsonRequest({ title: "Unique Merchant Alpha", amount: 250 }));
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.error).toBe(ERROR_MESSAGES.AI_RATE_LIMITED);
  });

  it("returns 503 for AI_UNAVAILABLE", async () => {
    vi.mocked(suggestCategoriesWithAi).mockRejectedValue(new Error(ERROR_MESSAGES.AI_UNAVAILABLE));

    const res = await POST(jsonRequest({ title: "Unavailable Merchant", amount: 120 }));
    expect(res.status).toBe(503);
  });

  it("returns 502 for AI suggest failure", async () => {
    vi.mocked(suggestCategoriesWithAi).mockRejectedValue(
      new Error(ERROR_MESSAGES.AI_SUGGEST_CATEGORY_FAILED.replace("{message}", "please try again")),
    );

    const res = await POST(jsonRequest({ title: "Mystery merchant", amount: 10 }));
    expect(res.status).toBe(502);
  });

  it("returns 401 when auth fails", async () => {
    vi.mocked(requireUserFromRequest).mockRejectedValue(new UserAuthError("UNAUTHORIZED", 401));

    const res = await POST(jsonRequest({ title: "Coffee" }));
    expect(res.status).toBe(401);
  });

  it("returns 400 when title is missing", async () => {
    const res = await POST(jsonRequest({ title: "   " }));
    expect(res.status).toBe(400);
  });

  it("streams SSE results when the client opts in, without changing the JSON payload", async () => {
    vi.mocked(suggestCategoriesWithAi).mockResolvedValue([
      { category: "Food", confidence: 0.9, type: "expense" },
    ]);
    const res = await POST(
      new Request("http://localhost/api/suggest-category", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-token",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ title: "SSE Merchant", amount: 40 }),
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type") || "").toContain("text/event-stream");
    const text = await res.text();
    expect(text).toContain("event: result");
    expect(text).toContain("\"category\":\"Food\"");
  });
});
