import { describe, expect, it, vi } from "vitest";

import { GMAIL_ERROR_MESSAGES } from "@constants";

vi.mock("@/lib/gmail/googleAuth", () => ({
  resolveRedirectUri: vi.fn().mockReturnValue("http://localhost:3000/api/auth/gmail/callback"),
  parseSafeOAuthRedirectUri: vi.fn((u: string) => new URL(u)),
  exchangeCodeForTokens: vi.fn(),
}));

vi.mock("@/lib/gmail/oauthState", () => ({
  verifyOAuthState: vi.fn(),
}));

vi.mock("@/lib/gmail/storage", () => ({
  GmailStorageError: class GmailStorageError extends Error {
    code: string;
    status: number;
    constructor(message: string, code = "STORAGE_ERROR", status = 500) {
      super(message);
      this.name = "GmailStorageError";
      this.code = code;
      this.status = status;
    }
  },
  getStoredGmailAccount: vi.fn(),
  saveGmailTokens: vi.fn(),
}));

import { exchangeCodeForTokens } from "@/lib/gmail/googleAuth";
import { verifyOAuthState } from "@/lib/gmail/oauthState";
import { getStoredGmailAccount, saveGmailTokens } from "@/lib/gmail/storage";

import { GET } from "./route";

describe("GET /api/auth/gmail/callback", () => {
  it("redirects with gmail_error when code missing", async () => {
    const res = await GET(new Request("http://localhost/api/auth/gmail/callback?error=access_denied"));
    expect(res.status).toBeGreaterThanOrEqual(300);
    expect(res.status).toBeLessThan(400);
    const location = res.headers.get("location") ?? "";
    expect(location).toContain("gmail_error=");
  });

  it("redirects with invalid state when state verification fails", async () => {
    vi.mocked(verifyOAuthState).mockReturnValue(null);
    const res = await GET(
      new Request("http://localhost/api/auth/gmail/callback?code=abc&state=bad"),
    );
    const location = res.headers.get("location") ?? "";
    expect(location).toContain("gmail_error=");
    const gmailError = new URL(location).searchParams.get("gmail_error");
    expect(gmailError).toBe(GMAIL_ERROR_MESSAGES.OAUTH_STATE_INVALID);
  });

  it("redirects with gmail_error when neither Google nor storage has a refresh token", async () => {
    vi.mocked(verifyOAuthState).mockReturnValue("uid-1");
    vi.mocked(exchangeCodeForTokens).mockResolvedValue({
      access_token: "acc-1",
      expires_in: 3600,
    });
    vi.mocked(getStoredGmailAccount).mockResolvedValue(null);

    const res = await GET(new Request("http://localhost/api/auth/gmail/callback?code=abc&state=ok"));
    const location = res.headers.get("location") ?? "";
    expect(location).toContain("gmail_error=");
    expect(saveGmailTokens).not.toHaveBeenCalled();
  });

  it("preserves existing refresh token when Google omits refresh_token", async () => {
    vi.mocked(verifyOAuthState).mockReturnValue("uid-1");
    vi.mocked(exchangeCodeForTokens).mockResolvedValue({
      access_token: "acc-2",
      expires_in: 3600,
    });
    vi.mocked(getStoredGmailAccount).mockResolvedValue({
      userId: "uid-1",
      email: "user@example.com",
      refreshToken: "existing-rt",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    const res = await GET(new Request("http://localhost/api/auth/gmail/callback?code=abc&state=ok"));
    const location = res.headers.get("location") ?? "";
    expect(location).toContain("gmail=connected");
    expect(saveGmailTokens).toHaveBeenCalledWith(
      "uid-1",
      expect.objectContaining({ refreshToken: "existing-rt", accessToken: "acc-2" }),
    );
  });
});