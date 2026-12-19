import { beforeEach, describe, expect, it, vi } from "vitest";

const firestoreMocks = vi.hoisted(() => ({
  get: vi.fn(),
  set: vi.fn(),
  commit: vi.fn(),
  isConfigured: vi.fn(),
}));

vi.mock("@/lib/firebaseAdmin", () => ({
  isFirebaseAdminConfigured: () => firestoreMocks.isConfigured(),
  getAdminFirestore: () => ({
    collection: () => ({
      where: () => ({ get: firestoreMocks.get }),
      doc: () => ({ id: "new-cat" }),
    }),
    batch: () => ({
      set: firestoreMocks.set,
      commit: firestoreMocks.commit,
    }),
  }),
}));

import { ensureSuggestedCategoriesForUser } from "./ensureSuggestedCategories";

describe("ensureSuggestedCategoriesForUser", () => {
  beforeEach(() => {
    firestoreMocks.isConfigured.mockReturnValue(true);
    firestoreMocks.get.mockResolvedValue({ docs: [] });
    firestoreMocks.set.mockReset();
    firestoreMocks.commit.mockReset();
    firestoreMocks.commit.mockResolvedValue(undefined);
  });

  it("skips Firestore when every suggestion is a built-in category", async () => {
    const links = await ensureSuggestedCategoriesForUser("user-1", [
      { category: "Groceries", type: "expense" },
    ]);
    expect(links).toEqual([{ category: "Groceries", type: "expense", created: false }]);
    expect(firestoreMocks.get).not.toHaveBeenCalled();
    expect(firestoreMocks.commit).not.toHaveBeenCalled();
  });

  it("creates a missing custom category bound to the authenticated user", async () => {
    const links = await ensureSuggestedCategoriesForUser("user-1", [
      { category: "Pet Care", type: "expense" },
    ]);
    expect(links).toEqual([{ category: "Pet Care", type: "expense", created: true }]);
    expect(firestoreMocks.set).toHaveBeenCalledTimes(1);
    expect(firestoreMocks.set.mock.calls[0]?.[1]).toMatchObject({
      userId: "user-1",
      name: "Pet Care",
      type: "expense",
    });
    expect(firestoreMocks.commit).toHaveBeenCalledTimes(1);
  });

  it("reuses an existing catalog category instead of creating a duplicate", async () => {
    firestoreMocks.get.mockResolvedValue({
      docs: [{ data: () => ({ name: "Pet Care", type: "expense" }) }],
    });
    const links = await ensureSuggestedCategoriesForUser("user-1", [
      { category: "pet care", type: "expense" },
    ]);
    expect(links).toEqual([{ category: "Pet Care", type: "expense", created: false }]);
    expect(firestoreMocks.commit).not.toHaveBeenCalled();
  });
});
