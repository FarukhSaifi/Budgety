import { describe, expect, it } from "vitest";

import {
  filterDuplicates,
  findDuplicateExtras,
  hasDuplicate,
  isDuplicateTransaction,
  isNearDuplicateTransaction,
  isSourceDuplicate,
  moneyIdentityKey,
  sourceIdentityKey,
  titlesLikelySameMerchant,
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

  it("treats drifted merchant titles on the same day and amount as the same payment", () => {
    const withdrawal = {
      date: "2026-12-14",
      type: "expense" as const,
      amount: 10000,
      title: "Cash Withdrawal",
    };
    expect(
      isNearDuplicateTransaction(withdrawal, { ...withdrawal, title: "Cash Withdrawal - South ATM" }),
    ).toBe(true);
    expect(
      titlesLikelySameMerchant(
        { ...withdrawal, title: "Dreampurse Technologies" },
        { ...withdrawal, title: "Dreampurse Technologies Private Limited" },
      ),
    ).toBe(true);
    expect(
      hasDuplicate(
        { ...withdrawal, title: "PREM MOTORS PRIVATE LI NEW DELHI IN", amount: 7928, date: "2026-12-09" },
        [{ date: "2026-12-09", type: "expense", amount: 7928, title: "Prem Motors Private Limited" }],
      ),
    ).toBe(true);
  });

  it.each([
    ["Cash Withdrawal ATM", "Cash Withdrawal NFS ATM South"],
    ["Xebia IT Architects India - Salary", "XEBIA IT ARCHITECTS I P L"],
    ["Excitel Broadband", "EXCITEL BROADBAND PRIV NEW DELHI IN"],
    ["Dreamplug Technologies Mumbai", "Rel*Dreamplug Paytech Cred.in"],
    ["Roppen Transportation Services Private Limited", "Roppen Transportation Services (Rapido)"],
    ["ICICI Bank Ltd Credit Card Withdrawal Refund", "ICICI Bank Credit Card Refund"],
    ["Amazon Pay E-Commerce", "AMAZON PAY IN E COMMERC BANGALORE IN"],
    ["Raz*Indus Appstore Privat Bengaluru", "RAZ*INDUS APPSTORE PRIVATBENGALURU KAIN"],
    ["UPI - Manju Devi", "UPI-MANJU DEVI"],
    ["Paid via CRED - FARUK H", "Paid via CRED"],
    ["PAYMENT RECEIVED 000DP016311104858MSksa2", "Payment Received"],
    ["Tata Capital Housing Finance - Home Loan", "Tata Capital Housing Finance"],
  ])("matches re-imported title variants %s / %s", (left, right) => {
    expect(
      isNearDuplicateTransaction(
        { date: "2026-11-30", type: "expense", amount: 100, title: left },
        { date: "2026-11-30", type: "expense", amount: 100, title: right },
      ),
    ).toBe(true);
  });

  it("keeps distinct same-day payments when the UPI reference or merchant differs", () => {
    expect(
      isNearDuplicateTransaction(
        { date: "2026-12-19", type: "expense", amount: 25, title: "UPI-671906404667-ANUPAM C" },
        { date: "2026-12-19", type: "expense", amount: 25, title: "UPI-671925430171-CHANDNI" },
      ),
    ).toBe(false);
    expect(
      isNearDuplicateTransaction(
        { date: "2026-11-10", type: "expense", amount: 350, title: "Gupta General Store" },
        { date: "2026-11-10", type: "expense", amount: 350, title: "Mani Ram Bhaskar" },
      ),
    ).toBe(false);
  });

  it("does not near-match two different clock times on the same day", () => {
    expect(
      isNearDuplicateTransaction(
        { date: "2026-12-18T09:15:00.000Z", type: "expense", amount: 100, title: "Cash Withdrawal" },
        { date: "2026-12-18T21:40:00.000Z", type: "expense", amount: 100, title: "Cash Withdrawal - ATM" },
      ),
    ).toBe(false);
  });

  it("keeps the clearest title when collecting ledger extras", () => {
    const extras = findDuplicateExtras([
      {
        id: "later",
        date: "2026-12-14",
        type: "expense",
        amount: 10000,
        title: "Cash Withdrawal - South ATM",
        createdAt: "2026-12-19T16:15:00.000Z",
      },
      {
        id: "first",
        date: "2026-12-14",
        type: "expense",
        amount: 10000,
        title: "Cash Withdrawal",
        createdAt: "2026-12-19T07:05:00.000Z",
      },
    ]);
    expect(extras.map((row) => row.id)).toEqual(["first"]);
  });

  it("matches glued and spaced payee names", () => {
    expect(
      isNearDuplicateTransaction(
        { date: "2026-03-29", type: "income", amount: 400000, title: "Vinay Kumar" },
        { date: "2026-03-29", type: "income", amount: 400000, title: "IMPS - VINAYKUMAR" },
      ),
    ).toBe(true);
    expect(
      isNearDuplicateTransaction(
        { date: "2026-04-07", type: "expense", amount: 1000, title: "Tarana Saifi" },
        { date: "2026-04-07", type: "expense", amount: 1000, title: "taranasaifi1 okicici" },
      ),
    ).toBe(true);
  });
});
