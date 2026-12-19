import { describe, expect, it } from "vitest";

import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@constants";

import { canonicalCategoryName } from "./categoryNormalize";

describe("canonicalCategoryName", () => {
  it("maps blank, other, and others to the type Other label", () => {
    expect(canonicalCategoryName("expense", "")).toBe(EXPENSE_CATEGORIES.OTHER);
    expect(canonicalCategoryName("expense", " other ")).toBe(EXPENSE_CATEGORIES.OTHER);
    expect(canonicalCategoryName("expense", "Others")).toBe(EXPENSE_CATEGORIES.OTHER);
    expect(canonicalCategoryName("income", "OTHER")).toBe(INCOME_CATEGORIES.OTHER);
    expect(canonicalCategoryName(undefined, null)).toBe(EXPENSE_CATEGORIES.OTHER);
  });

  it("restores built-in catalog casing and leaves custom names unchanged", () => {
    expect(canonicalCategoryName("expense", "shopping")).toBe(EXPENSE_CATEGORIES.SHOPPING);
    expect(canonicalCategoryName("expense", "HDFC")).toBe("HDFC");
    expect(canonicalCategoryName("income", "salary")).toBe(INCOME_CATEGORIES.SALARY);
  });
});
