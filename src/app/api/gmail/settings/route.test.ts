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
  updateAutoSyncSettings: vi.fn(),
}));

import { updateAutoSyncSettings } from "@/lib/gmail/storage";
import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

import { POST } from "./route";

describe("POST /api/gmail/settings", () => {
  beforeEach(() => {
    vi.mocked(requireOwnedUserId).mockResolvedValue({ userId: "uid-1" } as never);
    vi.mocked(updateAutoSyncSettings).mockResolvedValue(undefined);
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(requireOwnedUserId).mockRejectedValue(new UserAuthError(GMAIL_ERROR_MESSAGES.UNAUTHORIZED, 401));
    const res = await POST(
      new Request("http://localhost/api/gmail/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }),
    );
    expect(res.status).toBe(401);
  });

  it("returns 200 on success", async () => {
    const res = await POST(
      new Request("http://localhost/api/gmail/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer tok" },
        body: JSON.stringify({ userId: "uid-1", autoSyncEnabled: true, autoSyncIntervalHours: 24 }),
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(updateAutoSyncSettings).toHaveBeenCalledWith("uid-1", {
      autoSyncEnabled: true,
      autoSyncIntervalHours: 24,
    });
  });

  it("omits undefined interval when toggling auto-sync only", async () => {
    const res = await POST(
      new Request("http://localhost/api/gmail/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer tok" },
        body: JSON.stringify({ userId: "uid-1", autoSyncEnabled: false }),
      }),
    );
    expect(res.status).toBe(200);
    expect(updateAutoSyncSettings).toHaveBeenCalledWith("uid-1", { autoSyncEnabled: false });
  });
});