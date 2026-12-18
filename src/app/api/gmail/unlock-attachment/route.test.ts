import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_MESSAGES, GMAIL_ERROR_MESSAGES, STATEMENT_IMPORT } from "@constants";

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

vi.mock("@/lib/gmail/gmailClient", () => ({
  downloadGmailAttachment: vi.fn(),
}));

vi.mock("@/lib/statement/chunkedParse", () => ({
  parsePdfStatementChunked: vi.fn(),
}));

import { resolveGmailAccessToken } from "@/lib/gmail/accessToken";
import { downloadGmailAttachment } from "@/lib/gmail/gmailClient";
import { parsePdfStatementChunked } from "@/lib/statement/chunkedParse";
import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

import { POST } from "./route";

function jsonRequest(body: unknown, token = "Bearer tok"): Request {
  return new Request("http://localhost/api/gmail/unlock-attachment", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: token },
    body: JSON.stringify(body),
  });
}

describe("POST /api/gmail/unlock-attachment", () => {
  beforeEach(() => {
    vi.mocked(requireOwnedUserId).mockResolvedValue({ userId: "uid-1" } as never);
    vi.mocked(resolveGmailAccessToken).mockResolvedValue({ accessToken: "gmail-tok" } as never);
    vi.mocked(downloadGmailAttachment).mockResolvedValue(new Uint8Array([1, 2, 3]));
    vi.mocked(parsePdfStatementChunked).mockResolvedValue({
      transactions: [{ title: "Test", amount: 10, type: "expense", date: "2025-01-01" }],
      meta: { source: "pdf", chunksSucceeded: 1, chunksFailed: 0 },
    } as never);
  });

  it("returns 401 when auth fails", async () => {
    vi.mocked(requireOwnedUserId).mockRejectedValue(new UserAuthError("UNAUTHORIZED", 401));
    const res = await POST(jsonRequest({ messageId: "m", attachmentId: "a", pdfPassword: "p" }));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.code).toBe(STATEMENT_IMPORT.AUTH_UNAUTHORIZED_CODE);
  });

  it("returns 400 when messageId or attachmentId missing", async () => {
    const res = await POST(jsonRequest({ pdfPassword: "secret" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(GMAIL_ERROR_MESSAGES.UNLOCK_MISSING_FIELDS);
  });

  it("returns password-required when pdfPassword missing", async () => {
    const res = await POST(jsonRequest({ messageId: "m1", attachmentId: "a1" }));
    expect(res.status).toBe(STATEMENT_IMPORT.PDF_PASSWORD_REQUIRED_HTTP_STATUS);
    const body = await res.json();
    expect(body.code).toBe(STATEMENT_IMPORT.PDF_PASSWORD_CODES.REQUIRED);
  });

  it("returns 200 with transactions on success", async () => {
    const res = await POST(
      jsonRequest({ userId: "uid-1", messageId: "m1", attachmentId: "a1", pdfPassword: "pw" }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.transactions).toHaveLength(1);
    expect(body.transactions[0].sourceMessageId).toBe("m1");
    expect(body.meta.count).toBe(1);
  });

  it("returns 401 when Gmail is not connected", async () => {
    vi.mocked(resolveGmailAccessToken).mockRejectedValue(new Error("no tokens"));
    const res = await POST(jsonRequest({ messageId: "m", attachmentId: "a", pdfPassword: "p" }));
    expect(res.status).toBe(401);
  });

  it("returns 422 when parse yields no transactions", async () => {
    vi.mocked(parsePdfStatementChunked).mockResolvedValue({
      transactions: [],
      meta: { chunksSucceeded: 1, chunksFailed: 0 },
    } as never);
    const res = await POST(jsonRequest({ messageId: "m", attachmentId: "a", pdfPassword: "p" }));
    expect(res.status).toBe(422);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.STATEMENT_NO_TRANSACTIONS);
  });
});