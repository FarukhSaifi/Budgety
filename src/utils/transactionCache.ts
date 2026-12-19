import { TRANSACTIONS_CACHE_STORAGE_PREFIX, TRANSACTIONS_CACHE_UID_KEY } from "@constants";

import { FIRESTORE_QUERY } from "@constants/firestore";

import type { Transaction } from "@/types";

interface TransactionCachePayload {
  userId: string;
  savedAt: string;
  items: Transaction[];
}

function storageKey(userId: string): string {
  return `${TRANSACTIONS_CACHE_STORAGE_PREFIX}${userId}`;
}

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/** Drop unlock secrets before the ledger snapshot is written to localStorage. */
export function sanitizeCachedTransaction(tx: Transaction): Transaction {
  return {
    ...tx,
    statementPdfPassword: null,
    statementPdfPasswordRule: null,
  };
}

function isTransactionRow(value: unknown): value is Transaction {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<Transaction>;
  return typeof row.id === "string" && row.id.length > 0 && typeof row.userId === "string";
}

export function readTransactionCache(userId: string): Transaction[] {
  const uid = userId.trim();
  if (!uid || !canUseStorage()) return [];

  try {
    const raw = window.localStorage.getItem(storageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TransactionCachePayload;
    if (parsed?.userId !== uid || !Array.isArray(parsed.items)) return [];
    return parsed.items
      .filter(isTransactionRow)
      .filter((row) => row.userId === uid)
      .slice(0, FIRESTORE_QUERY.TRANSACTIONS_PAGE_SIZE)
      .map(sanitizeCachedTransaction);
  } catch {
    return [];
  }
}

export function readLastTransactionCacheUser(): string {
  if (!canUseStorage()) return "";
  try {
    return String(window.localStorage.getItem(TRANSACTIONS_CACHE_UID_KEY) ?? "").trim();
  } catch {
    return "";
  }
}

export function writeTransactionCache(userId: string, items: Transaction[]): void {
  const uid = userId.trim();
  if (!uid || !canUseStorage()) return;

  const owned = items
    .filter((row) => row.userId === uid)
    .slice(0, FIRESTORE_QUERY.TRANSACTIONS_PAGE_SIZE)
    .map(sanitizeCachedTransaction);

  const payload: TransactionCachePayload = {
    userId: uid,
    savedAt: new Date().toISOString(),
    items: owned,
  };

  try {
    window.localStorage.setItem(storageKey(uid), JSON.stringify(payload));
    window.localStorage.setItem(TRANSACTIONS_CACHE_UID_KEY, uid);
  } catch {
    // Quota or private-mode failures should not block the live ledger.
  }
}

export function clearTransactionCache(userId: string): void {
  const uid = userId.trim();
  if (!uid || !canUseStorage()) return;
  try {
    window.localStorage.removeItem(storageKey(uid));
    if (window.localStorage.getItem(TRANSACTIONS_CACHE_UID_KEY) === uid) {
      window.localStorage.removeItem(TRANSACTIONS_CACHE_UID_KEY);
    }
  } catch {
    // Ignore storage access errors on sign-out.
  }
}
