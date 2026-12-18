import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_MESSAGES } from "@constants";

import { ADMIN_USER_ROLES } from "@constants/admin";

vi.mock("@/lib/firebaseAdmin", () => ({
  isFirebaseAdminConfigured: vi.fn(),
  getAdminAuth: vi.fn(),
}));

vi.mock("@/lib/adminAuth", () => ({
  AdminAuthError: class AdminAuthError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.name = "AdminAuthError";
      this.status = status;
    }
  },
  requireAdminFromRequest: vi.fn(),
  isAllowlistedUid: vi.fn().mockReturnValue(false),
  isEffectiveAdmin: vi.fn().mockReturnValue(false),
  roleFromClaims: vi.fn().mockReturnValue(ADMIN_USER_ROLES.USER),
}));

const mockGetUser = vi.fn();
const mockSetClaims = vi.fn();
const mockUpdateUser = vi.fn();
const mockDeleteUser = vi.fn();

import { requireAdminFromRequest } from "@/lib/adminAuth";
import { getAdminAuth, isFirebaseAdminConfigured } from "@/lib/firebaseAdmin";

import { DELETE, PATCH } from "./route";

const baseUser = {
  uid: "target-u",
  email: "t@example.com",
  displayName: null,
  photoURL: null,
  disabled: false,
  customClaims: {},
  metadata: { creationTime: "t", lastSignInTime: "t" },
};

function patchRequest(body: unknown): Request {
  return new Request("http://localhost/api/admin/users/target-u", {
    method: "PATCH",
    headers: { Authorization: "Bearer admin", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("/api/admin/users/[uid]", () => {
  beforeEach(() => {
    vi.mocked(isFirebaseAdminConfigured).mockReturnValue(true);
    vi.mocked(requireAdminFromRequest).mockResolvedValue({ uid: "admin-actor" } as never);
    mockGetUser.mockResolvedValue(baseUser);
    mockSetClaims.mockResolvedValue(undefined);
    mockUpdateUser.mockResolvedValue(undefined);
    mockDeleteUser.mockResolvedValue(undefined);
    vi.mocked(getAdminAuth).mockReturnValue({
      getUser: mockGetUser,
      setCustomUserClaims: mockSetClaims,
      updateUser: mockUpdateUser,
      deleteUser: mockDeleteUser,
    } as never);
  });

  it("PATCH returns 401 when unauthenticated", async () => {
    const { AdminAuthError } = await import("@/lib/adminAuth");
    vi.mocked(requireAdminFromRequest).mockRejectedValue(new AdminAuthError("ADMIN_UNAUTHORIZED", 401));
    const res = await PATCH(patchRequest({ role: ADMIN_USER_ROLES.USER }), {
      params: Promise.resolve({ uid: "target-u" }),
    });
    expect(res.status).toBe(401);
  });

  it("PATCH returns 400 for empty body", async () => {
    const res = await PATCH(patchRequest({}), { params: Promise.resolve({ uid: "target-u" }) });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ADMIN_INVALID_BODY);
  });

  it("PATCH blocks self-demote", async () => {
    vi.mocked(requireAdminFromRequest).mockResolvedValue({ uid: "target-u" } as never);
    const res = await PATCH(patchRequest({ role: ADMIN_USER_ROLES.USER }), {
      params: Promise.resolve({ uid: "target-u" }),
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ADMIN_SELF_MODIFY_BLOCKED);
  });

  it("PATCH returns updated user on role change", async () => {
    mockGetUser
      .mockResolvedValueOnce(baseUser)
      .mockResolvedValueOnce({ ...baseUser, customClaims: { admin: true } });
    const res = await PATCH(patchRequest({ role: ADMIN_USER_ROLES.ADMIN }), {
      params: Promise.resolve({ uid: "target-u" }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.user.uid).toBe("target-u");
    expect(mockSetClaims).toHaveBeenCalled();
  });

  it("DELETE blocks self-delete", async () => {
    vi.mocked(requireAdminFromRequest).mockResolvedValue({ uid: "target-u" } as never);
    const res = await DELETE(
      new Request("http://localhost/api/admin/users/target-u", {
        method: "DELETE",
        headers: { Authorization: "Bearer admin" },
      }),
      { params: Promise.resolve({ uid: "target-u" }) },
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ADMIN_SELF_MODIFY_BLOCKED);
  });
});