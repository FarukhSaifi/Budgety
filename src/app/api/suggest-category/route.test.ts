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
  suggestCategoryWithAi: vi.fn(),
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

import { suggestCategoryWithAi } from "@/lib/category/suggestCategory";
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
    vi.mocked(suggestCategoryWithAi).mockReset();
    checkRateLimit.mockReturnValue({ allowed: true, remaining: 29, retryAfterMs: 0 });
  });

  it("returns 429 when rate limited", async () => {
    checkRateLimit.mockReturnValue({ allowed: false, remaining: 0, retryAfterMs: 3000 });
    const res = await POST(jsonRequest({ title: "Swiggy" }));
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.API_RATE_LIMITED);
  });

  it("returns category suggestion on success", async () => {
    vi.mocked(suggestCategoryWithAi).mockResolvedValue({
      category: "Food",
      confidence: 0.9,
      type: "expense",
    } as never);
    const res = await POST(jsonRequest({ title: "Swiggy", amount: 250 }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.category).toBe("Food");
    expect(res.headers.get("X-RateLimit-Remaining")).toBe("29");
  });

  it("returns 503 for AI_RATE_LIMITED", async () => {
    vi.mocked(suggestCategoryWithAi).mockRejectedValue(new Error(ERROR_MESSAGES.AI_RATE_LIMITED));

    const res = await POST(jsonRequest({ title: "Unique Merchant Alpha", amount: 250 }));
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.error).toBe(ERROR_MESSAGES.AI_RATE_LIMITED);
  });

  it("returns 503 for AI_UNAVAILABLE", async () => {
    vi.mocked(suggestCategoryWithAi).mockRejectedValue(new Error(ERROR_MESSAGES.AI_UNAVAILABLE));

    const res = await POST(jsonRequest({ title: "Uber", amount: 120 }));
    expect(res.status).toBe(503);
  });

  it("returns 502 for AI suggest failure", async () => {
    vi.mocked(suggestCategoryWithAi).mockRejectedValue(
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
});
