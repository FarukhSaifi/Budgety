import { describe, expect, it } from "vitest";

import {
  filterDuplicates,
  hasDuplicate,
  isDuplicateTransaction,
  isSourceDuplicate,
  moneyIdentityKey,
  sourceIdentityKey,
} from "./duplicateDetection";

describe("hard duplicate detection", () => {
  const base = {
    date: "2026-12-18",
    type: "expense" as const,
    amount: 100,
    title: "Swiggy  Hot",
  };

  it("matches money identity with normalized description and amount tolerance", () => {
    expect(isDuplicateTransaction(base, { ...base, description: "swiggy hot", amount: 100.005 })).toBe(
      true,
    );
    expect(moneyIdentityKey(base)).toBe(moneyIdentityKey({ ...base, title: "  SWIGGY HOT " }));
  });

  it("requires exact timestamp equality (same day with different times is not a duplicate)", () => {
    const morning = { ...base, date: "2026-12-18T09:15:00.000Z" };
    const evening = { ...base, date: "2026-12-18T21:40:00.000Z" };
    expect(isDuplicateTransaction(morning, evening)).toBe(false);
    expect(isDuplicateTransaction(morning, { ...morning })).toBe(true);
    // Date-only vs datetime with time must not collapse to same-day match.
    expect(isDuplicateTransaction(base, morning)).toBe(false);
    expect(moneyIdentityKey(morning)).not.toBe(moneyIdentityKey(evening));
  });

  it("does not match when date, type, amount, or merchant differ", () => {
    expect(isDuplicateTransaction(base, { ...base, date: "2026-12-17" })).toBe(false);
    expect(isDuplicateTransaction(base, { ...base, type: "income" })).toBe(false);
    expect(isDuplicateTransaction(base, { ...base, amount: 101 })).toBe(false);
    expect(isDuplicateTransaction(base, { ...base, title: "Zomato" })).toBe(false);
  });

  it("matches Gmail source identity for alerts without attachments", () => {
    const a = { ...base, sourceMessageId: "msg-1", title: "Worded differently" };
    const b = { ...base, sourceMessageId: "msg-1", title: "Other wording" };
    expect(isSourceDuplicate(a, b)).toBe(true);
    expect(sourceIdentityKey(a)).toBe("msg:msg-1|2026-12-18|expense|100.00");
  });

  it("source identity also requires exact timestamps", () => {
    const a = {
      ...base,
      date: "2026-12-18T10:00:00.000Z",
      sourceMessageId: "msg-1",
      title: "Worded differently",
    };
    const b = {
      ...base,
      date: "2026-12-18T11:00:00.000Z",
      sourceMessageId: "msg-1",
      title: "Other wording",
    };
    expect(isSourceDuplicate(a, b)).toBe(false);
  });

  it("keeps statement siblings distinct via attachment + money identity", () => {
    const a = { ...base, sourceMessageId: "msg-1", sourceAttachmentId: "att-1", title: "A" };
    const b = { ...base, sourceMessageId: "msg-1", sourceAttachmentId: "att-1", title: "B" };
    expect(isSourceDuplicate(a, b)).toBe(false);
  });
});

describe("filterDuplicates", () => {
  it("drops exists_in_database and duplicate_in_batch hard dupes", () => {
    const existing = [{ date: "2026-12-18", type: "expense" as const, amount: 50, title: "Uber" }];
    const batch = [
      { date: "2026-12-18", type: "expense" as const, amount: 50, title: "Uber" },
      { date: "2026-12-18", type: "expense" as const, amount: 75, title: "Metro" },
      { date: "2026-12-18", type: "expense" as const, amount: 75, title: "Metro" },
    ];

    const result = filterDuplicates(batch, existing);
    expect(result.filtered).toHaveLength(1);
    expect(result.filtered[0]?.title).toBe("Metro");
    expect(result.duplicateCount).toBe(2);
    expect(result.duplicates.map((d) => d.reason)).toEqual([
      "exists_in_database",
      "duplicate_in_batch",
    ]);
  });

  it("hasDuplicate is true for money or source matches", () => {
    const existing = [
      { date: "2026-12-18", type: "expense" as const, amount: 10, title: "Tea", sourceMessageId: "m1" },
    ];
    expect(hasDuplicate({ date: "2026-12-18", type: "expense", amount: 10, title: "Tea" }, existing)).toBe(
      true,
    );
    expect(
      hasDuplicate(
        { date: "2026-12-18", type: "expense", amount: 10, title: "Coffee", sourceMessageId: "m1" },
        existing,
      ),
    ).toBe(true);
  });
});
