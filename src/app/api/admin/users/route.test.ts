import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_MESSAGES } from "@constants";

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
  isEffectiveAdmin: vi.fn().mockReturnValue(false),
  roleFromClaims: vi.fn().mockReturnValue("user"),
}));

import { requireAdminFromRequest } from "@/lib/adminAuth";
import { getAdminAuth, isFirebaseAdminConfigured } from "@/lib/firebaseAdmin";

import { GET } from "./route";

describe("GET /api/admin/users", () => {
  beforeEach(() => {
    vi.mocked(isFirebaseAdminConfigured).mockReturnValue(true);
    vi.mocked(requireAdminFromRequest).mockResolvedValue({ uid: "admin-1" } as never);
    vi.mocked(getAdminAuth).mockReturnValue({
      listUsers: vi.fn().mockResolvedValue({
        users: [
          {
            uid: "u1",
            email: "a@example.com",
            displayName: "A",
            photoURL: null,
            disabled: false,
            customClaims: {},
            metadata: { creationTime: "t", lastSignInTime: "t" },
          },
        ],
        pageToken: undefined,
      }),
    } as never);
  });

  it("returns 401 without bearer token", async () => {
    const { AdminAuthError } = await import("@/lib/adminAuth");
    vi.mocked(requireAdminFromRequest).mockRejectedValue(new AdminAuthError("ADMIN_UNAUTHORIZED", 401));
    const res = await GET(new Request("http://localhost/api/admin/users"));
    expect(res.status).toBe(401);
  });

  it("returns paginated users list", async () => {
    const res = await GET(
      new Request("http://localhost/api/admin/users", { headers: { Authorization: "Bearer admin" } }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.users).toHaveLength(1);
    expect(body.users[0].uid).toBe("u1");
    expect(body.nextPageToken).toBeNull();
  });

  it("returns 503 when SDK missing", async () => {
    vi.mocked(isFirebaseAdminConfigured).mockReturnValue(false);
    const res = await GET(new Request("http://localhost/api/admin/users"));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ADMIN_SDK_NOT_CONFIGURED);
  });
});