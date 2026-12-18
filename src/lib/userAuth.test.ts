import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyIdToken = vi.fn();
const isFirebaseAdminConfigured = vi.fn();

vi.mock("@/lib/firebaseAdmin", () => ({
  isFirebaseAdminConfigured: () => isFirebaseAdminConfigured(),
  getAdminAuth: () => ({ verifyIdToken }),
}));

import { GMAIL_ERROR_MESSAGES } from "@constants";

import { requireOwnedUserId, requireUserFromRequest, UserAuthError } from "./userAuth";

function requestWithBearer(token?: string, extraHeaders?: HeadersInit): Request {
  const headers = new Headers(extraHeaders);
  if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);
  return new Request("http://localhost/api/gmail/sync", { method: "POST", headers });
}

describe("userAuth binding", () => {
  beforeEach(() => {
    verifyIdToken.mockReset();
    isFirebaseAdminConfigured.mockReset();
    isFirebaseAdminConfigured.mockReturnValue(true);
    verifyIdToken.mockResolvedValue({ uid: "uid-real" });
  });

  it("rejects missing bearer token with 401", async () => {
    await expect(requireUserFromRequest(requestWithBearer())).rejects.toMatchObject({
      name: "UserAuthError",
      status: 401,
      message: GMAIL_ERROR_MESSAGES.UNAUTHORIZED,
    });
  });

  it("rejects when Firebase Admin is not configured", async () => {
    isFirebaseAdminConfigured.mockReturnValue(false);
    await expect(requireUserFromRequest(requestWithBearer("tok"))).rejects.toMatchObject({
      status: 503,
      message: "FIREBASE_ADMIN_NOT_CONFIGURED",
    });
  });

  it("binds userId to authenticated uid and ignores mismatched client ids", async () => {
    const owned = await requireOwnedUserId(requestWithBearer("good-token"), "uid-real");
    expect(owned.userId).toBe("uid-real");

    await expect(requireOwnedUserId(requestWithBearer("good-token"), "uid-other")).rejects.toMatchObject({
      status: 403,
      message: GMAIL_ERROR_MESSAGES.USER_MISMATCH,
    });
  });

  it("uses token uid when client omits userId", async () => {
    const owned = await requireOwnedUserId(requestWithBearer("good-token"), null);
    expect(owned.userId).toBe("uid-real");
    expect(owned.decoded.uid).toBe("uid-real");
  });

  it("surfaces UserAuthError from invalid tokens", async () => {
    verifyIdToken.mockRejectedValue(new Error("bad token"));
    await expect(requireUserFromRequest(requestWithBearer("bad"))).rejects.toBeInstanceOf(UserAuthError);
  });
});
