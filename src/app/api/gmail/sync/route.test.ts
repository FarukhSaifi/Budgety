import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_MESSAGES, GMAIL_ERROR_MESSAGES } from "@constants";

vi.mock("@/lib/userAuth", () => ({
  UserAuthError: class UserAuthError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.name = "UserAuthError";
      this.status = status;
    }
  },
  requireOwnedUserId: vi.fn(),
}));

const syncMocks = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  searchGmailMessages: vi.fn(),
  updateLastSync: vi.fn(),
  flagNearDuplicatesWithAi: vi.fn(),
}));

vi.mock("@/lib/rateLimit", () => ({
  checkRateLimit: (...args: unknown[]) => syncMocks.checkRateLimit(...args),
}));

vi.mock("@/lib/gmail/accessToken", () => ({
  GmailAuthError: class GmailAuthError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  },
  resolveGmailAccessToken: vi.fn(),
}));

vi.mock("@/lib/gmail/bankFilters", () => ({
  buildGmailBankQuery: () => "query",
}));

vi.mock("@/lib/gmail/gmailClient", () => ({
  searchGmailMessages: (...args: unknown[]) => syncMocks.searchGmailMessages(...args),
  getGmailMessage: vi.fn(),
  downloadGmailAttachment: vi.fn(),
}));

vi.mock("@/lib/gmail/credSync", () => ({
  syncCredEmails: vi.fn().mockResolvedValue({
    bills: [],
    spendTransactions: [],
    emailsScanned: 0,
    errors: [],
  }),
}));

vi.mock("@/lib/gmail/storage", () => ({
  updateLastSync: (...args: unknown[]) => syncMocks.updateLastSync(...args),
}));

vi.mock("@/lib/statement/aiNearDuplicate", () => ({
  flagNearDuplicatesWithAi: (...args: unknown[]) => syncMocks.flagNearDuplicatesWithAi(...args),
}));

vi.mock("@/lib/gmail/ledgerForDedupe", () => ({
  loadOwnedLedgerForDedupe: vi.fn().mockResolvedValue(null),
}));

import { resolveGmailAccessToken } from "@/lib/gmail/accessToken";
import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

import { POST } from "./route";

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/gmail/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer tok" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/gmail/sync", () => {
  beforeEach(() => {
    vi.mocked(requireOwnedUserId).mockResolvedValue({ userId: "uid-1" } as never);
    vi.mocked(resolveGmailAccessToken).mockResolvedValue({ accessToken: "gmail" } as never);
    syncMocks.checkRateLimit.mockReturnValue({ allowed: true, remaining: 4, retryAfterMs: 0 });
    syncMocks.searchGmailMessages.mockResolvedValue([]);
    syncMocks.updateLastSync.mockResolvedValue(undefined);
    syncMocks.flagNearDuplicatesWithAi.mockResolvedValue({ transactions: [], meta: {} });
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(requireOwnedUserId).mockRejectedValue(new UserAuthError(GMAIL_ERROR_MESSAGES.UNAUTHORIZED, 401));
    const res = await POST(jsonRequest({}));
    expect(res.status).toBe(401);
  });

  it("returns 429 when rate limited", async () => {
    syncMocks.checkRateLimit.mockReturnValue({ allowed: false, remaining: 0, retryAfterMs: 5000 });
    const res = await POST(jsonRequest({}));
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.API_RATE_LIMITED);
    expect(res.headers.get("Retry-After")).toBeTruthy();
  });

  it("returns 400 for invalid date range", async () => {
    const res = await POST(
      jsonRequest({ startDate: "2025-02-01", endDate: "2025-01-01" }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(GMAIL_ERROR_MESSAGES.INVALID_DATE_RANGE);
  });

  it("returns 200 with sync response shape when Gmail connected", async () => {
    const res = await POST(jsonRequest({ userId: "uid-1", includeCred: false }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("transactions");
    expect(body).toHaveProperty("meta");
    expect(body.meta).toHaveProperty("emailsScanned");
    expect(body.meta).toHaveProperty("duplicatesCount");
  });

  it("returns 401 when Gmail account not connected", async () => {
    vi.mocked(resolveGmailAccessToken).mockRejectedValue(new Error("disconnected"));
    const res = await POST(jsonRequest({}));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe(GMAIL_ERROR_MESSAGES.ACCOUNT_NOT_CONNECTED);
  });
});