import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "@/types";

import {
  clearTransactionCache,
  readLastTransactionCacheUser,
  readTransactionCache,
  sanitizeCachedTransaction,
  writeTransactionCache,
} from "./transactionCache";

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear() {
      data.clear();
    },
    getItem(key: string) {
      return data.get(key) ?? null;
    },
    key(index: number) {
      return [...data.keys()][index] ?? null;
    },
    removeItem(key: string) {
      data.delete(key);
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}

function tx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: "tx-1",
    userId: "uid-1",
    title: "Coffee",
    amount: 40,
    type: "expense",
    category: "Other",
    paymentMode: "UPI",
    date: "2026-12-18",
    isRecurring: false,
    statementPdfPassword: "secret",
    statementPdfPasswordRule: "name4_dob",
    ...overrides,
  };
}

describe("transactionCache", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { localStorage: memoryStorage() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("strips statement unlock secrets from cached rows", () => {
    expect(sanitizeCachedTransaction(tx()).statementPdfPassword).toBeNull();
    expect(sanitizeCachedTransaction(tx()).statementPdfPasswordRule).toBeNull();
  });

  it("round-trips only the signed-in user's rows", () => {
    writeTransactionCache("uid-1", [tx(), tx({ id: "tx-2", userId: "uid-other" })]);
    const cached = readTransactionCache("uid-1");
    expect(cached).toHaveLength(1);
    expect(cached[0]?.id).toBe("tx-1");
    expect(cached[0]?.statementPdfPassword).toBeNull();
    expect(readLastTransactionCacheUser()).toBe("uid-1");
    expect(readTransactionCache("uid-other")).toEqual([]);
  });

  it("clears a user's cache without touching another account", () => {
    writeTransactionCache("uid-1", [tx()]);
    writeTransactionCache("uid-2", [tx({ id: "tx-9", userId: "uid-2" })]);
    clearTransactionCache("uid-1");
    expect(readTransactionCache("uid-1")).toEqual([]);
    expect(readTransactionCache("uid-2")).toHaveLength(1);
    expect(readLastTransactionCacheUser()).toBe("uid-2");
  });
});
