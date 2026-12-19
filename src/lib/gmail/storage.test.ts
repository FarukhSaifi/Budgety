import { beforeEach, describe, expect, it, vi } from "vitest";

const firestoreMocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
  isConfigured: vi.fn(),
}));

vi.mock("@/lib/firebaseAdmin", () => ({
  isFirebaseAdminConfigured: () => firestoreMocks.isConfigured(),
  getAdminFirestore: () => ({
    collection: () => ({
      doc: () => ({
        get: firestoreMocks.get,
        set: firestoreMocks.set,
        delete: firestoreMocks.delete,
      }),
    }),
  }),
}));

import {
  __resetGmailQuotaCooldownForTests,
  getStoredGmailAccount,
  GmailStorageError,
  saveGmailTokens,
  updateAutoSyncSettings,
} from "./storage";

describe("gmail storage Firestore persistence", () => {
  beforeEach(() => {
    __resetGmailQuotaCooldownForTests();
    firestoreMocks.isConfigured.mockReturnValue(true);
    firestoreMocks.get.mockResolvedValue({ exists: false, data: () => undefined });
    firestoreMocks.set.mockResolvedValue(undefined);
    firestoreMocks.delete.mockResolvedValue(undefined);
  });

  it("omits undefined fields when updating auto-sync settings", async () => {
    await updateAutoSyncSettings("uid-1", { autoSyncEnabled: true, autoSyncIntervalHours: undefined });

    expect(firestoreMocks.set).toHaveBeenCalledTimes(1);
    const [payload, options] = firestoreMocks.set.mock.calls[0] as [Record<string, unknown>, { merge: boolean }];
    expect(options).toEqual({ merge: true });
    expect(payload.autoSyncEnabled).toBe(true);
    expect("autoSyncIntervalHours" in payload).toBe(false);
    expect(typeof payload.updatedAt).toBe("string");
  });

  it("preserves existing Firestore preferences and omits undefined fields on saveGmailTokens", async () => {
    firestoreMocks.get.mockResolvedValue({
      exists: true,
      data: () => ({
        userId: "uid-2",
        email: "saved@example.com",
        refreshToken: "saved-rt",
        autoSyncEnabled: false,
        autoSyncIntervalHours: 48,
        lastSyncAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      }),
    });

    await saveGmailTokens("uid-2", {
      accessToken: "new-access",
      expiresIn: 3600,
    });

    expect(firestoreMocks.set).toHaveBeenCalledTimes(1);
    const [payload, options] = firestoreMocks.set.mock.calls[0] as [Record<string, unknown>, { merge: boolean }];
    expect(options).toEqual({ merge: true });
    expect(payload.refreshToken).toBe("saved-rt");
    expect(payload.email).toBe("saved@example.com");
    expect(payload.autoSyncEnabled).toBe(false);
    expect(payload.autoSyncIntervalHours).toBe(48);
    expect(payload.lastSyncAt).toBe("2026-12-01T00:00:00.000Z");
    expect(Object.values(payload).every((v) => v !== undefined)).toBe(true);
  });

  it("omits accessToken and expiresAt when not provided and no prior values exist", async () => {
    await saveGmailTokens("uid-3", { refreshToken: "rt-3" });

    const [payload] = firestoreMocks.set.mock.calls[0] as [Record<string, unknown>];
    expect("accessToken" in payload).toBe(false);
    expect("expiresAt" in payload).toBe(false);
    expect("lastSyncAt" in payload).toBe(false);
  });

  it("falls back to shared in-memory store in non-production on Firestore RESOURCE_EXHAUSTED", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const quotaErr = Object.assign(new Error("8 RESOURCE_EXHAUSTED: Quota exceeded."), { code: 8 });
    firestoreMocks.set.mockRejectedValueOnce(quotaErr);
    firestoreMocks.get.mockRejectedValue(quotaErr);

    await expect(saveGmailTokens("uid-quota-dev", { refreshToken: "rt-dev", email: "dev@example.com" })).resolves.toBeUndefined();
    const stored = await getStoredGmailAccount("uid-quota-dev");
    expect(stored?.refreshToken).toBe("rt-dev");
    expect(stored?.email).toBe("dev@example.com");

    // Subsequent reads during cooldown skip Firestore completely.
    const callsAfterFirst = firestoreMocks.get.mock.calls.length;
    await getStoredGmailAccount("uid-quota-dev");
    expect(firestoreMocks.get.mock.calls.length).toBe(callsAfterFirst);

    warnSpy.mockRestore();
  });

  it("throws GmailStorageError in production on Firestore RESOURCE_EXHAUSTED", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("NODE_ENV", "production");
    const quotaErr = Object.assign(new Error("8 RESOURCE_EXHAUSTED: Quota exceeded."), { code: 8 });
    firestoreMocks.set.mockRejectedValueOnce(quotaErr);

    await expect(saveGmailTokens("uid-quota-prod", { refreshToken: "rt-prod" })).rejects.toBeInstanceOf(
      GmailStorageError,
    );
    vi.unstubAllEnvs();
    warnSpy.mockRestore();
  });
});
