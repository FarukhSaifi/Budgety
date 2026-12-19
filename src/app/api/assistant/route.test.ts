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

vi.mock("@/lib/ai/geminiClient", () => ({
  generateGeminiText: vi.fn(),
  hasGeminiApiKey: vi.fn(),
}));

import { generateGeminiText, hasGeminiApiKey } from "@/lib/ai/geminiClient";
import { requireUserFromRequest, UserAuthError } from "@/lib/userAuth";

import { POST } from "./route";

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer tok" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/assistant", () => {
  beforeEach(() => {
    vi.mocked(requireUserFromRequest).mockResolvedValue({ uid: "u1" } as never);
    vi.mocked(hasGeminiApiKey).mockReturnValue(true);
    vi.mocked(generateGeminiText).mockResolvedValue("Here is your budget tip.");
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(requireUserFromRequest).mockRejectedValue(new UserAuthError("UNAUTHORIZED", 401));
    const res = await POST(jsonRequest({ consent: true, message: "hi" }));
    expect(res.status).toBe(401);
  });

  it("returns 403 when consent missing", async () => {
    const res = await POST(jsonRequest({ message: "How much did I spend?" }));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ASSISTANT_CONSENT_REQUIRED);
  });

  it("returns 400 when message empty", async () => {
    const res = await POST(jsonRequest({ consent: true, message: "   " }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ASSISTANT_EMPTY_MESSAGE);
  });

  it("returns 503 when API key missing", async () => {
    vi.mocked(hasGeminiApiKey).mockReturnValue(false);
    const res = await POST(jsonRequest({ consent: true, message: "Summarize spending" }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.AI_API_KEY_MISSING);
  });

  it("returns 200 with reply on success", async () => {
    const res = await POST(jsonRequest({ consent: true, message: "Hello", snapshot: {} }));
    expect(res.status).toBe(200);
    expect((await res.json()).reply).toBe("Here is your budget tip.");
    expect(generateGeminiText).toHaveBeenCalledWith(
      expect.objectContaining({ dedupeKey: expect.stringContaining("assistant:u1:") }),
    );
  });

  it("returns 503 when AI is rate limited or unavailable", async () => {
    vi.mocked(generateGeminiText).mockRejectedValueOnce(new Error(ERROR_MESSAGES.AI_RATE_LIMITED));
    const res = await POST(jsonRequest({ consent: true, message: "Budget summary" }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.AI_RATE_LIMITED);
  });
});