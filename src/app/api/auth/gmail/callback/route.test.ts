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
  saveGmailTokens: vi.fn(),
}));

import { verifyOAuthState } from "@/lib/gmail/oauthState";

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
});