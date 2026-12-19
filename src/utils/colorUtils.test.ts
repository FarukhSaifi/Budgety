import { describe, expect, it } from "vitest";

import { EXPENSE_CATEGORIES } from "@constants";

import { buildGroupedCategoryChartSlices } from "./colorUtils";

describe("buildGroupedCategoryChartSlices", () => {
  it("keeps every category when the list fits in the top slice count", () => {
    const { slices, total } = buildGroupedCategoryChartSlices(
      { Housing: 40, Groceries: 20, Other: 10 },
      5,
    );

    expect(total).toBe(70);
    expect(slices.map((slice) => slice.name)).toEqual(["Housing", "Groceries", "Other"]);
  });

  it("folds the tail into an existing Other slice instead of adding a second Other", () => {
    const { slices, total } = buildGroupedCategoryChartSlices(
      {
        Housing: 100,
        Groceries: 80,
        Shopping: 60,
        Other: 50,
        Transport: 40,
        Dining: 10,
        Health: 5,
      },
      5,
    );

    const names = slices.map((slice) => slice.name);
    expect(total).toBe(345);
    expect(names).toEqual(["Housing", "Groceries", "Other", "Shopping", "Transport"]);
    expect(new Set(names).size).toBe(names.length);
    expect(slices.find((slice) => slice.name === EXPENSE_CATEGORIES.OTHER)?.value).toBe(65);
  });

  it("appends one Other slice when the tail has no existing Other category", () => {
    const { slices } = buildGroupedCategoryChartSlices(
      {
        Housing: 100,
        Groceries: 80,
        Shopping: 60,
        Transport: 40,
        Dining: 20,
        Health: 5,
      },
      5,
    );

    expect(slices.map((slice) => slice.name)).toEqual([
      "Housing",
      "Groceries",
      "Shopping",
      "Transport",
      "Dining",
      EXPENSE_CATEGORIES.OTHER,
    ]);
    expect(slices.at(-1)?.value).toBe(5);
  });

  it("merges category names that differ only by case", () => {
    const { slices } = buildGroupedCategoryChartSlices({ Other: 10, other: 4, Housing: 20 }, 5);
    expect(slices.filter((slice) => slice.name === EXPENSE_CATEGORIES.OTHER)).toHaveLength(1);
    expect(slices.find((slice) => slice.name === EXPENSE_CATEGORIES.OTHER)?.value).toBe(14);
  });
});
