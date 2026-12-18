import { beforeEach, describe, expect, it, vi } from "vitest";

import { GMAIL_ERROR_MESSAGES } from "@constants";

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

const googleAuthMocks = vi.hoisted(() => ({
  isGoogleOAuthConfigured: vi.fn(),
  resolveRedirectUri: vi.fn(),
  buildGoogleAuthUrl: vi.fn(),
}));

vi.mock("@/lib/gmail/googleAuth", () => ({
  isGoogleOAuthConfigured: (...args: unknown[]) => googleAuthMocks.isGoogleOAuthConfigured(...args),
  resolveRedirectUri: (...args: unknown[]) => googleAuthMocks.resolveRedirectUri(...args),
  buildGoogleAuthUrl: (...args: unknown[]) => googleAuthMocks.buildGoogleAuthUrl(...args),
}));

vi.mock("@/lib/gmail/oauthState", () => ({
  createOAuthState: vi.fn().mockReturnValue("signed-state"),
}));

import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

import { GET } from "./route";

describe("GET /api/auth/gmail/url", () => {
  beforeEach(() => {
    vi.mocked(requireOwnedUserId).mockResolvedValue({ userId: "uid-1" } as never);
    googleAuthMocks.isGoogleOAuthConfigured.mockReturnValue(true);
    googleAuthMocks.resolveRedirectUri.mockReturnValue("http://localhost:3000/api/auth/gmail/callback");
    googleAuthMocks.buildGoogleAuthUrl.mockReturnValue("https://accounts.google.com/o/oauth2/auth?state=xyz");
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(requireOwnedUserId).mockRejectedValue(new UserAuthError(GMAIL_ERROR_MESSAGES.UNAUTHORIZED, 401));
    const res = await GET(new Request("http://localhost/api/auth/gmail/url"));
    expect(res.status).toBe(401);
  });

  it("returns 503 when OAuth not configured", async () => {
    googleAuthMocks.isGoogleOAuthConfigured.mockReturnValue(false);
    const res = await GET(
      new Request("http://localhost/api/auth/gmail/url?userId=uid-1", {
        headers: { Authorization: "Bearer tok" },
      }),
    );
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.isConfigured).toBe(false);
  });

  it("returns auth url when configured", async () => {
    const res = await GET(
      new Request("http://localhost/api/auth/gmail/url?userId=uid-1", {
        headers: { Authorization: "Bearer tok" },
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.url).toContain("accounts.google.com");
    expect(body.isConfigured).toBe(true);
  });
});