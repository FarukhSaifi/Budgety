import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  INVESTMENT_CATEGORIES,
} from "@constants";

import type { TransactionType } from "@/types";

const INCOME_LIST = Object.values(INCOME_CATEGORIES) as string[];
const EXPENSE_LIST = [
  ...new Set([
    ...Object.values(EXPENSE_CATEGORIES),
    ...Object.values(INVESTMENT_CATEGORIES),
  ]),
] as string[];

const MAX_CATEGORY_LEN = 40;

export function builtInCategoriesForType(type: TransactionType): string[] {
  return type === "income" ? INCOME_LIST : EXPENSE_LIST;
}

export function sanitizeCategoryName(value: unknown): string {
  return String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[^\w\s&/+.-]/gi, "")
    .slice(0, MAX_CATEGORY_LEN)
    .trim();
}

/** Prefer Title Case for newly invented labels. */
export function toTitleCaseCategory(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((word) => {
      if (word.length <= 3 && word === word.toUpperCase()) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

export interface ResolveCategoryResult {
  category: string;
  /** True when the name is not in built-ins + extras (should be persisted). */
  isNew: boolean;
}

const OTHER_ALIASES = new Set(["other", "others"]);

/**
 * Canonical label for a stored or imported category.
 * Blank values and Other/Others aliases collapse to the type's Other.
 * Built-in names keep their catalog casing. Custom names stay as trimmed text.
 */
export function canonicalCategoryName(type: TransactionType | undefined, value: unknown): string {
  const raw = String(value ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const other = type === "income" ? INCOME_CATEGORIES.OTHER : EXPENSE_CATEGORIES.OTHER;
  if (!raw || OTHER_ALIASES.has(raw.toLowerCase())) return other;

  const lists = type
    ? builtInCategoriesForType(type)
    : [...INCOME_LIST, ...EXPENSE_LIST];
  const match = lists.find((name) => name.toLowerCase() === raw.toLowerCase());
  return match ?? raw;
}

/**
 * Resolve a category label for a transaction type.
 * Prefers canonical casing from known lists; otherwise accepts a sanitized
 * custom name (AI-invented) instead of forcing "Other".
 */
export function resolveCategoryName(
  type: TransactionType,
  value: unknown,
  extras: string[] = [],
): ResolveCategoryResult {
  const raw = sanitizeCategoryName(value);
  const other =
    type === "income" ? INCOME_CATEGORIES.OTHER : EXPENSE_CATEGORIES.OTHER;

  if (!raw) {
    return { category: other, isNew: false };
  }

  const allowed = [
    ...builtInCategoriesForType(type),
    ...extras.filter(Boolean),
  ];
  const match = allowed.find((c) => c.toLowerCase() === raw.toLowerCase());
  if (match) {
    return { category: match, isNew: false };
  }

  if (raw.toLowerCase() === other.toLowerCase()) {
    return { category: other, isNew: false };
  }

  const titled = toTitleCaseCategory(raw);
  const builtIn = builtInCategoriesForType(type);
  const isBuiltIn = builtIn.some((c) => c.toLowerCase() === titled.toLowerCase());
  return { category: titled, isNew: !isBuiltIn };
}

export interface CategoryBuckets {
  income: string[];
  expense: string[];
}

/**
 * Collect unique custom category names from typed rows (for Redux persistence).
 */
export function collectNovelCategories(
  rows: Array<{ type: TransactionType; category?: string | null }>,
  knownExtras: CategoryBuckets = { income: [], expense: [] },
): CategoryBuckets {
  const income: string[] = [];
  const expense: string[] = [];
  const seenIncome = new Set(
    [...INCOME_LIST, ...(knownExtras.income ?? [])].map((c) => c.toLowerCase()),
  );
  const seenExpense = new Set(
    [...EXPENSE_LIST, ...(knownExtras.expense ?? [])].map((c) =>
      c.toLowerCase(),
    ),
  );

  for (const row of rows) {
    const name = sanitizeCategoryName(row.category);
    if (!name) continue;
    const other =
      row.type === "income"
        ? INCOME_CATEGORIES.OTHER
        : EXPENSE_CATEGORIES.OTHER;
    if (name.toLowerCase() === other.toLowerCase()) continue;

    if (row.type === "income") {
      if (seenIncome.has(name.toLowerCase())) continue;
      seenIncome.add(name.toLowerCase());
      income.push(toTitleCaseCategory(name));
    } else {
      if (seenExpense.has(name.toLowerCase())) continue;
      seenExpense.add(name.toLowerCase());
      expense.push(toTitleCaseCategory(name));
    }
  }

  return { income, expense };
}

function pushUniqueName(list: string[], seen: Set<string>, name: unknown): void {
  const trimmed = String(name ?? "").trim();
  if (!trimmed) return;
  const key = trimmed.toLowerCase();
  if (seen.has(key)) return;
  seen.add(key);
  list.push(trimmed);
}

/** Merge discovered category buckets, de-duplicating by case-insensitive name. */
export function mergeDiscoveredCategories(
  ...buckets: Array<Partial<CategoryBuckets> | undefined>
): CategoryBuckets {
  const income: string[] = [];
  const expense: string[] = [];
  const seenIncome = new Set<string>();
  const seenExpense = new Set<string>();

  for (const bucket of buckets) {
    for (const name of bucket?.income ?? []) pushUniqueName(income, seenIncome, name);
    for (const name of bucket?.expense ?? []) pushUniqueName(expense, seenExpense, name);
  }

  return { income, expense };
}
