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

vi.mock("@/lib/gmail/storage", () => ({
  getGmailStatus: vi.fn(),
}));

const { isGoogleOAuthConfigured } = vi.hoisted(() => ({
  isGoogleOAuthConfigured: vi.fn(),
}));
vi.mock("@/lib/gmail/googleAuth", () => ({
  isGoogleOAuthConfigured: () => isGoogleOAuthConfigured(),
}));

import { getGmailStatus } from "@/lib/gmail/storage";
import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

import { GET } from "./route";

describe("GET /api/gmail/status", () => {
  beforeEach(() => {
    isGoogleOAuthConfigured.mockReturnValue(true);
    vi.mocked(requireOwnedUserId).mockResolvedValue({ userId: "uid-1" } as never);
    vi.mocked(getGmailStatus).mockResolvedValue({
      connected: false,
      email: null,
      lastSyncAt: null,
    } as never);
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(requireOwnedUserId).mockRejectedValue(new UserAuthError(GMAIL_ERROR_MESSAGES.UNAUTHORIZED, 401));
    const res = await GET(new Request("http://localhost/api/gmail/status"));
    expect(res.status).toBe(401);
  });

  it("returns status payload with isConfigured", async () => {
    const res = await GET(
      new Request("http://localhost/api/gmail/status?userId=uid-1", {
        headers: { Authorization: "Bearer tok" },
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.connected).toBe(false);
    expect(body.isConfigured).toBe(true);
  });
});