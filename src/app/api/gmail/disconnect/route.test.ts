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
  removeGmailAccount: vi.fn(),
}));

import { removeGmailAccount } from "@/lib/gmail/storage";
import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

import { POST } from "./route";

describe("POST /api/gmail/disconnect", () => {
  beforeEach(() => {
    vi.mocked(requireOwnedUserId).mockResolvedValue({ userId: "uid-1" } as never);
    vi.mocked(removeGmailAccount).mockResolvedValue(undefined);
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(requireOwnedUserId).mockRejectedValue(new UserAuthError(GMAIL_ERROR_MESSAGES.UNAUTHORIZED, 401));
    const res = await POST(
      new Request("http://localhost/api/gmail/disconnect", { method: "POST", body: "{}" }),
    );
    expect(res.status).toBe(401);
  });

  it("returns 200 when disconnect succeeds", async () => {
    const res = await POST(
      new Request("http://localhost/api/gmail/disconnect", {
        method: "POST",
        headers: { Authorization: "Bearer tok", "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "uid-1" }),
      }),
    );
    expect(res.status).toBe(200);
    expect(removeGmailAccount).toHaveBeenCalledWith("uid-1");
  });
});