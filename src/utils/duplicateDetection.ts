import { DUPLICATE_MATCH } from "@constants";

import type { Transaction, TransactionType } from "@/types";

export interface DuplicateCheckable {
  date: string;
  type: TransactionType | string;
  amount: number;
  description?: string;
  title?: string;
  /** Gmail message id — when present, re-sync of the same mail hard-dedupes. */
  sourceMessageId?: string | null;
  sourceAttachmentId?: string | null;
  cardLast4?: string | null;
}

export interface LedgerDuplicateRow extends DuplicateCheckable {
  id: string;
  createdAt?: string;
}

function normalizeDescription(description: string | undefined | null): string {
  if (!description) return "";
  return description.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Exact timestamp key for hard-duplicate checks.
 * Same calendar day with different times must NOT match — only identical
 * timestamp strings (after trim) count as the same moment.
 */
function exactTimestampKey(date: string | undefined | null): string {
  if (!date) return "";
  return String(date).trim();
}

function calendarDay(date: string | undefined | null): string {
  const raw = String(date ?? "").trim();
  const match = raw.match(DUPLICATE_MATCH.DATE_PREFIX_PATTERN);
  return match?.[1] ?? "";
}

function hasClockTime(date: string | undefined | null): boolean {
  return DUPLICATE_MATCH.CLOCK_TIME_PATTERN.test(String(date ?? ""));
}

/**
 * Near-duplicate dates: two clock times must be identical.
 * Date-only ledger rows (Firestore stores YYYY-MM-DD) match any stamp on that day.
 */
function nearDuplicateDatesMatch(date1: string, date2: string): boolean {
  if (hasClockTime(date1) && hasClockTime(date2)) {
    return exactTimestampKey(date1) === exactTimestampKey(date2);
  }
  const day1 = calendarDay(date1);
  const day2 = calendarDay(date2);
  return Boolean(day1) && day1 === day2;
}

function getDescription(tx: DuplicateCheckable): string {
  return normalizeDescription(tx.description ?? tx.title);
}

function amountsEqual(amount1: number, amount2: number, tolerance = DUPLICATE_MATCH.AMOUNT_TOLERANCE): boolean {
  return Math.abs(amount1 - amount2) < tolerance;
}

function upiReference(tx: DuplicateCheckable): string | null {
  const text = `${tx.title ?? ""} ${tx.description ?? ""}`;
  const match = text.match(DUPLICATE_MATCH.UPI_REF_PATTERN);
  return match?.[1] ?? null;
}

function cardLast4(tx: DuplicateCheckable): string {
  return String(tx.cardLast4 ?? "").trim();
}

const STOP_TOKENS = new Set<string>(DUPLICATE_MATCH.STOP_TOKENS);

function expandTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .map((token) => DUPLICATE_MATCH.TITLE_EXPANSIONS[token as keyof typeof DUPLICATE_MATCH.TITLE_EXPANSIONS] ?? token)
    .join(" ");
}

function merchantTokens(title: string): string[] {
  return expandTitle(title)
    .split(" ")
    .map((token) => token.trim())
    .filter((token) => token.length >= DUPLICATE_MATCH.MIN_TOKEN_LENGTH && !STOP_TOKENS.has(token) && !/^\d+$/.test(token));
}

function compactTitle(title: string): string {
  return expandTitle(title).replace(/\s+/g, "");
}

function merchantSignature(tx: DuplicateCheckable): { normalized: string; tokens: string[]; raw: string; compact: string } {
  const raw = getDescription(tx);
  const tokens = merchantTokens(raw);
  return { normalized: tokens.join(" "), tokens, raw, compact: compactTitle(raw) };
}

function isCashWithdrawal(signature: { raw: string }): boolean {
  return DUPLICATE_MATCH.CASH_WITHDRAWAL_PATTERN.test(signature.raw);
}

function tokenCovered(token: string, tokens: string[], normalized: string): boolean {
  if (tokens.includes(token)) return true;
  if (token.length < DUPLICATE_MATCH.MIN_DISTINCTIVE_TOKEN_LENGTH) return false;
  return normalized.includes(token) || tokens.some((other) => other.includes(token) || token.includes(other));
}

/** True when two titles are wording variants of the same merchant payment. */
export function titlesLikelySameMerchant(
  left: DuplicateCheckable,
  right: DuplicateCheckable,
): boolean {
  const a = merchantSignature(left);
  const b = merchantSignature(right);
  if (a.compact && b.compact) {
    const shorterCompact = a.compact.length <= b.compact.length ? a.compact : b.compact;
    const longerCompact = shorterCompact === a.compact ? b.compact : a.compact;
    if (
      shorterCompact.length >= DUPLICATE_MATCH.MIN_COMPACT_LENGTH &&
      (shorterCompact === longerCompact || longerCompact.includes(shorterCompact))
    ) {
      return true;
    }
  }
  if (!a.normalized || !b.normalized) return false;
  if (a.normalized === b.normalized) return true;

  const shorter = a.normalized.length <= b.normalized.length ? a : b;
  const longer = shorter === a ? b : a;
  if (
    shorter.normalized.length >= DUPLICATE_MATCH.MIN_PREFIX_LENGTH &&
    longer.normalized.startsWith(shorter.normalized)
  ) {
    return true;
  }

  if (isCashWithdrawal(a) && isCashWithdrawal(b)) return true;

  if (
    shorter.tokens.length > 0 &&
    shorter.tokens.every((token) => tokenCovered(token, longer.tokens, longer.normalized))
  ) {
    const distinctive = shorter.tokens.some((token) => token.length >= DUPLICATE_MATCH.MIN_DISTINCTIVE_TOKEN_LENGTH);
    if (shorter.tokens.length >= DUPLICATE_MATCH.MIN_SHARED_TOKENS || distinctive) return true;
  }

  const shared = shorter.tokens.filter((token) => tokenCovered(token, longer.tokens, longer.normalized));
  const distinctiveShared = shared.filter((token) => token.length >= DUPLICATE_MATCH.MIN_DISTINCTIVE_TOKEN_LENGTH);
  if (distinctiveShared.length >= DUPLICATE_MATCH.MIN_SHARED_TOKENS) return true;
  if (
    distinctiveShared.length >= 1 &&
    shared.length >= DUPLICATE_MATCH.MIN_SHARED_TOKENS &&
    shared.length / shorter.tokens.length >= DUPLICATE_MATCH.SHARED_TOKEN_RATIO
  ) {
    return true;
  }

  return false;
}

/** Money identity: exact timestamp + type + normalized merchant + amount (±0.01). */
export function moneyIdentityKey(tx: DuplicateCheckable): string {
  return `${exactTimestampKey(tx.date)}|${tx.type}|${getDescription(tx)}|${Number(tx.amount).toFixed(2)}`;
}

/**
 * Gmail provenance identity when message id is known.
 * - Alerts (no attachment): messageId + exact timestamp/type/amount (merchant wording may drift on re-parse).
 * - Statements (attachment id): include money identity so same-timestamp same-amount siblings stay distinct.
 */
export function sourceIdentityKey(tx: DuplicateCheckable): string | null {
  const messageId = tx.sourceMessageId?.trim();
  if (!messageId) return null;
  const attachment = (tx.sourceAttachmentId || "").trim();
  if (attachment) {
    return `msg:${messageId}|att:${attachment}|${moneyIdentityKey(tx)}`;
  }
  return `msg:${messageId}|${exactTimestampKey(tx.date)}|${tx.type}|${Number(tx.amount).toFixed(2)}`;
}

/** True when timestamp (exact), type, amount (±0.01), and normalized description/title match. */
export function isDuplicateTransaction(
  transaction1: DuplicateCheckable | null | undefined,
  transaction2: DuplicateCheckable | null | undefined,
): boolean {
  if (!transaction1 || !transaction2) return false;
  if (exactTimestampKey(transaction1.date) !== exactTimestampKey(transaction2.date)) {
    return false;
  }
  if (transaction1.type !== transaction2.type) return false;
  if (!amountsEqual(Number(transaction1.amount), Number(transaction2.amount))) {
    return false;
  }
  return getDescription(transaction1) === getDescription(transaction2);
}

/**
 * Same payment re-imported with a drifted merchant title.
 * Different UPI references or card last-4 stay distinct.
 */
export function isNearDuplicateTransaction(
  transaction1: DuplicateCheckable | null | undefined,
  transaction2: DuplicateCheckable | null | undefined,
): boolean {
  if (!transaction1 || !transaction2) return false;
  if (transaction1.type !== transaction2.type) return false;
  if (!amountsEqual(Number(transaction1.amount), Number(transaction2.amount))) {
    return false;
  }
  if (!nearDuplicateDatesMatch(transaction1.date, transaction2.date)) return false;

  const upi1 = upiReference(transaction1);
  const upi2 = upiReference(transaction2);
  if (upi1 && upi2 && upi1 !== upi2) return false;

  const card1 = cardLast4(transaction1);
  const card2 = cardLast4(transaction2);
  if (card1 && card2 && card1 !== card2) return false;

  if (upi1 && upi2 && upi1 === upi2) return true;
  return titlesLikelySameMerchant(transaction1, transaction2);
}

/** Same Gmail mail + amount/date/type (description may drift slightly across re-parses). */
export function isSourceDuplicate(
  transaction1: DuplicateCheckable | null | undefined,
  transaction2: DuplicateCheckable | null | undefined,
): boolean {
  if (!transaction1 || !transaction2) return false;
  const a = sourceIdentityKey(transaction1);
  const b = sourceIdentityKey(transaction2);
  if (!a || !b) return false;
  return a === b;
}

function isSamePayment(left: DuplicateCheckable, right: DuplicateCheckable): boolean {
  return (
    isDuplicateTransaction(left, right) ||
    isSourceDuplicate(left, right) ||
    isNearDuplicateTransaction(left, right)
  );
}

export function hasDuplicate(
  newTransaction: DuplicateCheckable,
  existingTransactions: DuplicateCheckable[] | Transaction[],
): boolean {
  if (!newTransaction || !existingTransactions?.length) return false;
  return existingTransactions.some((existing) => isSamePayment(newTransaction, existing));
}

export interface DuplicateGroup {
  transaction: DuplicateCheckable;
  duplicates: DuplicateCheckable[];
  indices: number[];
}

export function findDuplicates(transactions: DuplicateCheckable[]): DuplicateGroup[] {
  if (!transactions?.length) return [];

  const duplicates: DuplicateGroup[] = [];
  const processed = new Set<number>();

  for (let i = 0; i < transactions.length; i++) {
    if (processed.has(i)) continue;

    const transaction = transactions[i];
    const duplicateGroup = [transaction];
    const duplicateIndices = [i];

    for (let j = i + 1; j < transactions.length; j++) {
      if (processed.has(j)) continue;
      if (isSamePayment(transaction, transactions[j])) {
        duplicateGroup.push(transactions[j]);
        duplicateIndices.push(j);
        processed.add(j);
      }
    }

    if (duplicateGroup.length > 1) {
      duplicates.push({
        transaction,
        duplicates: duplicateGroup.slice(1),
        indices: duplicateIndices,
      });
      processed.add(i);
    }
  }

  return duplicates;
}

/**
 * Extra ledger rows that repeat an earlier payment.
 * Keeps the earliest `createdAt` in each cluster (then the longer title).
 */
export function findDuplicateExtras<T extends LedgerDuplicateRow>(transactions: T[]): T[] {
  if (!transactions?.length) return [];

  const parent = transactions.map((_, index) => index);
  const find = (index: number): number => {
    let current = index;
    while (parent[current] !== current) {
      parent[current] = parent[parent[current]];
      current = parent[current];
    }
    return current;
  };
  const union = (a: number, b: number) => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA !== rootB) parent[rootB] = rootA;
  };

  for (let i = 0; i < transactions.length; i++) {
    for (let j = i + 1; j < transactions.length; j++) {
      if (isSamePayment(transactions[i], transactions[j])) union(i, j);
    }
  }

  const clusters = new Map<number, number[]>();
  transactions.forEach((_, index) => {
    const root = find(index);
    const list = clusters.get(root) ?? [];
    list.push(index);
    clusters.set(root, list);
  });

  const extras: T[] = [];
  for (const indices of clusters.values()) {
    if (indices.length < 2) continue;
    const ranked = indices
      .map((index) => transactions[index])
      .sort((a, b) => {
        const titleLen = getDescription(b).length - getDescription(a).length;
        if (titleLen !== 0) return titleLen;
        const created = String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? ""));
        if (created !== 0) return created;
        return a.id.localeCompare(b.id);
      });
    extras.push(...ranked.slice(1));
  }
  return extras;
}

export type DuplicateReason = "exists_in_database" | "duplicate_in_batch";

export interface FilteredDuplicate {
  transaction: DuplicateCheckable;
  index: number;
  reason: DuplicateReason;
}

export interface FilterDuplicatesResult {
  filtered: DuplicateCheckable[];
  duplicates: FilteredDuplicate[];
  duplicateCount: number;
}

/**
 * Filters out rows that match existing transactions (or earlier rows in the batch)
 * by money identity, Gmail source identity, or a drifted merchant title.
 */
export function filterDuplicates<T extends DuplicateCheckable>(
  transactions: T[],
  existingTransactions: DuplicateCheckable[] = [],
): { filtered: T[]; duplicates: FilteredDuplicate[]; duplicateCount: number } {
  if (!transactions?.length) {
    return { filtered: [], duplicates: [], duplicateCount: 0 };
  }

  const filtered: T[] = [];
  const duplicates: FilteredDuplicate[] = [];

  transactions.forEach((transaction, index) => {
    if (hasDuplicate(transaction, existingTransactions)) {
      duplicates.push({
        transaction,
        index,
        reason: "exists_in_database",
      });
      return;
    }

    if (hasDuplicate(transaction, filtered)) {
      duplicates.push({
        transaction,
        index,
        reason: "duplicate_in_batch",
      });
      return;
    }

    filtered.push(transaction);
  });

  return {
    filtered,
    duplicates,
    duplicateCount: duplicates.length,
  };
}
