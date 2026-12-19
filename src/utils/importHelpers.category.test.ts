import { describe, expect, it } from "vitest";

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@constants";

import type { ParsedStatementTransaction } from "@/lib/statement/types";

import { parsedToStaging, stagingToTransactions, type StagingRow } from "./importHelpers";

function parsed(
  overrides: Partial<ParsedStatementTransaction> & Pick<ParsedStatementTransaction, "title">,
): ParsedStatementTransaction {
  return {
    amount: 100,
    type: "expense",
    category: "other",
    paymentMode: "UPI",
    date: "2026-12-18",
    isRecurring: false,
    imported: true,
    ...overrides,
  };
}

describe("PDF import category canonicalization", () => {
  it("collapses blank and other aliases on Gmail and manual staging rows", () => {
    const rows = parsedToStaging([
      parsed({ title: "Unknown merchant xyz", category: "other" }),
      parsed({ title: "Unknown ledger row qzx", category: "" }),
      parsed({ title: "Salary credit", type: "income", category: "OTHERS" }),
    ]);

    expect(rows.map((row) => row.category)).toEqual([
      EXPENSE_CATEGORIES.OTHER,
      EXPENSE_CATEGORIES.OTHER,
      INCOME_CATEGORIES.OTHER,
    ]);
  });

  it("writes a single Other category when staging rows are approved", () => {
    const staging: StagingRow[] = [
      {
        key: "row-1",
        title: "Cafe",
        amount: 40,
        type: "expense",
        category: " others ",
        paymentMode: "UPI",
        date: "2026-12-18",
        selected: true,
      },
    ];

    expect(stagingToTransactions(staging, "uid-1")[0]?.category).toBe(EXPENSE_CATEGORIES.OTHER);
  });
});
