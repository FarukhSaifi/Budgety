import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_MESSAGES } from "@constants";

vi.mock("@/lib/firebaseAdmin", () => ({
  isFirebaseAdminConfigured: vi.fn(),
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
}));

import { requireAdminFromRequest } from "@/lib/adminAuth";
import { isFirebaseAdminConfigured } from "@/lib/firebaseAdmin";

import { GET } from "./route";

describe("GET /api/admin/me", () => {
  beforeEach(() => {
    vi.mocked(isFirebaseAdminConfigured).mockReturnValue(true);
    vi.mocked(requireAdminFromRequest).mockResolvedValue({ uid: "admin-1" } as never);
  });

  it("returns 503 when Admin SDK not configured", async () => {
    vi.mocked(isFirebaseAdminConfigured).mockReturnValue(false);
    const res = await GET(new Request("http://localhost/api/admin/me"));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ADMIN_SDK_NOT_CONFIGURED);
  });

  it("returns 401 when not authenticated", async () => {
    const { AdminAuthError } = await import("@/lib/adminAuth");
    vi.mocked(requireAdminFromRequest).mockRejectedValue(new AdminAuthError("ADMIN_UNAUTHORIZED", 401));
    const res = await GET(new Request("http://localhost/api/admin/me"));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ADMIN_UNAUTHORIZED);
  });

  it("returns 403 when user is not admin", async () => {
    const { AdminAuthError } = await import("@/lib/adminAuth");
    vi.mocked(requireAdminFromRequest).mockRejectedValue(new AdminAuthError("ADMIN_FORBIDDEN", 403));
    const res = await GET(
      new Request("http://localhost/api/admin/me", { headers: { Authorization: "Bearer user-token" } }),
    );
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.ADMIN_FORBIDDEN);
  });

  it("returns isAdmin and uid for admin caller", async () => {
    const res = await GET(
      new Request("http://localhost/api/admin/me", { headers: { Authorization: "Bearer admin-token" } }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ isAdmin: true, uid: "admin-1" });
  });
});