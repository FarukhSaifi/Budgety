import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { FIRESTORE_COLLECTIONS } from "@constants/firestore";
import { GMAIL_DEFAULTS } from "@constants/gmail";

import type { GmailConnectionStatus } from "@/types/gmail";

import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/firebaseAdmin";

export interface StoredGmailAccount {
  userId: string;
  email: string | null;
  refreshToken: string;
  accessToken?: string;
  expiresAt?: number;
  lastSyncAt?: string;
  autoSyncEnabled?: boolean;
  autoSyncIntervalHours?: number;
  updatedAt: string;
}

// Share the in-memory fallback across Next.js dev route modules (globalThis survives route recompilation).
// Also persist to an OS temp file in local dev (never prod/tests) so connections survive
// `next dev` restarts or multi-worker reloads while Firestore quota is exhausted.
const DEV_FALLBACK_FILE = join(tmpdir(), "budgety-gmail-integrations-dev.json");

function isLocalDevPersistenceEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test" && process.env.VITEST !== "true";
}

function readDevFallbackFile(): Map<string, StoredGmailAccount> {
  const map = new Map<string, StoredGmailAccount>();
  if (!isLocalDevPersistenceEnabled()) return map;
  try {
    const raw = readFileSync(DEV_FALLBACK_FILE, "utf8");
    const parsed = JSON.parse(raw) as Record<string, StoredGmailAccount>;
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === "object") map.set(k, v);
    }
  } catch {
    // Missing or unreadable temp file — start empty.
  }
  return map;
}

function writeDevFallbackFile(map: Map<string, StoredGmailAccount>): void {
  if (!isLocalDevPersistenceEnabled()) return;
  try {
    const obj: Record<string, StoredGmailAccount> = {};
    for (const [k, v] of map.entries()) obj[k] = v;
    writeFileSync(DEV_FALLBACK_FILE, JSON.stringify(obj), { encoding: "utf8", mode: 0o600 });
  } catch {
    // Non-fatal in dev.
  }
}

const FIRESTORE_QUOTA_COOLDOWN_MS = 5 * 60_000;

const globalForGmail = globalThis as typeof globalThis & {
  __budgetyGmailMemoryStore?: Map<string, StoredGmailAccount>;
  __budgetyGmailQuotaCooldownUntil?: number;
};

function isInQuotaCooldown(): boolean {
  return (globalForGmail.__budgetyGmailQuotaCooldownUntil ?? 0) > Date.now();
}

function markFirestoreQuotaExceeded(): void {
  globalForGmail.__budgetyGmailQuotaCooldownUntil = Date.now() + FIRESTORE_QUOTA_COOLDOWN_MS;
}

export function __resetGmailQuotaCooldownForTests(): void {
  globalForGmail.__budgetyGmailQuotaCooldownUntil = 0;
}
const localMemoryStore =
  globalForGmail.__budgetyGmailMemoryStore ??
  (globalForGmail.__budgetyGmailMemoryStore = readDevFallbackFile());

function readLocalFallback(userId: string): StoredGmailAccount | null {
  const cached = localMemoryStore.get(userId);
  if (cached) return cached;
  if (isLocalDevPersistenceEnabled()) {
    const disk = readDevFallbackFile();
    const fromDisk = disk.get(userId);
    if (fromDisk) {
      localMemoryStore.set(userId, fromDisk);
      return fromDisk;
    }
  }
  return null;
}

function writeLocalFallback(userId: string, account: StoredGmailAccount): void {
  localMemoryStore.set(userId, account);
  writeDevFallbackFile(localMemoryStore);
}

function deleteLocalFallback(userId: string): void {
  localMemoryStore.delete(userId);
  writeDevFallbackFile(localMemoryStore);
}

export class GmailStorageError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = "STORAGE_ERROR", status = 500) {
    super(message);
    this.name = "GmailStorageError";
    this.code = code;
    this.status = status;
  }
}

export function isFirestoreQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: unknown; message?: unknown; details?: unknown };
  if (e.code === 8 || e.code === "RESOURCE_EXHAUSTED" || e.code === "resource-exhausted") {
    return true;
  }
  const text = `${String(e.message ?? "")} ${String(e.details ?? "")}`;
  return /RESOURCE_EXHAUSTED|quota exceeded/i.test(text);
}

function logFirestoreReadError(context: string, err: unknown): void {
  if (isFirestoreQuotaError(err)) {
    markFirestoreQuotaExceeded();
    console.warn(`[gmail/storage] ${context}: Firestore quota exceeded; using fallback.`);
    return;
  }
  console.warn(`[gmail/storage] ${context}:`, err);
}

function handleFirestoreWriteError(context: string, err: unknown): void {
  const isQuota = isFirestoreQuotaError(err);
  if (isQuota) {
    markFirestoreQuotaExceeded();
    console.warn(`[gmail/storage] ${context}: Firestore quota exceeded.`);
  } else {
    console.error(`[gmail/storage] ${context}:`, err);
  }

  // In local dev, allow the shared globalThis memory fallback so Gmail stays usable
  // even when Firebase Spark daily quota is exhausted.
  if (isQuota && process.env.NODE_ENV !== "production") {
    return;
  }

  if (isQuota) {
    throw new GmailStorageError(
      "Firestore daily quota exceeded — could not save Gmail connection. Wait for quota reset or upgrade Firebase.",
      "FIRESTORE_QUOTA_EXCEEDED",
      503,
    );
  }
  throw err;
}

const COLLECTION_NAME = FIRESTORE_COLLECTIONS.GMAIL_INTEGRATIONS;

/** Firestore rejects objects with `undefined` values unless stripped. */
function omitUndefined<T extends object>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      out[key as keyof T] = value as T[keyof T];
    }
  }
  return out;
}

async function readStoredForMerge(userId: string): Promise<StoredGmailAccount | null> {
  if (isFirebaseAdminConfigured() && !isInQuotaCooldown()) {
    try {
      const db = getAdminFirestore();
      const snap = await db.collection(COLLECTION_NAME).doc(userId).get();
      if (snap.exists) {
        return snap.data() as StoredGmailAccount;
      }
    } catch (err) {
      logFirestoreReadError("Failed reading existing account for merge", err);
    }
  }

  return readLocalFallback(userId);
}

export async function saveGmailTokens(
  userId: string,
  data: {
    refreshToken?: string;
    accessToken?: string;
    expiresIn?: number;
    email?: string | null;
    autoSyncEnabled?: boolean;
    autoSyncIntervalHours?: number;
    lastSyncAt?: string;
  },
): Promise<void> {
  const expiresAt = typeof data.expiresIn === "number" ? Date.now() + data.expiresIn * 1000 : undefined;
  const existing = await readStoredForMerge(userId);
  const refreshToken = data.refreshToken?.trim() || existing?.refreshToken || "";

  const payload = omitUndefined<StoredGmailAccount>({
    userId,
    email: data.email ?? existing?.email ?? null,
    refreshToken,
    accessToken: data.accessToken ?? existing?.accessToken,
    expiresAt: expiresAt ?? existing?.expiresAt,
    lastSyncAt: data.lastSyncAt ?? existing?.lastSyncAt,
    autoSyncEnabled: data.autoSyncEnabled ?? existing?.autoSyncEnabled ?? true,
    autoSyncIntervalHours:
      data.autoSyncIntervalHours ?? existing?.autoSyncIntervalHours ?? GMAIL_DEFAULTS.AUTO_SYNC_INTERVAL_HOURS,
    updatedAt: new Date().toISOString(),
  }) as StoredGmailAccount;

  writeLocalFallback(userId, payload);

  if (isFirebaseAdminConfigured() && !isInQuotaCooldown()) {
    try {
      const db = getAdminFirestore();
      await db.collection(COLLECTION_NAME).doc(userId).set(payload, { merge: true });
    } catch (err) {
      handleFirestoreWriteError("Failed saving Gmail tokens to Firestore", err);
    }
  }
}

export async function getStoredGmailAccount(userId: string): Promise<StoredGmailAccount | null> {
  if (isFirebaseAdminConfigured() && !isInQuotaCooldown()) {
    try {
      const db = getAdminFirestore();
      const snap = await db.collection(COLLECTION_NAME).doc(userId).get();
      if (snap.exists) {
        return snap.data() as StoredGmailAccount;
      }
    } catch (err) {
      logFirestoreReadError("Failed reading Gmail account from Firestore", err);
    }
  }

  return readLocalFallback(userId);
}

export async function updateAutoSyncSettings(
  userId: string,
  settings: { autoSyncEnabled?: boolean; autoSyncIntervalHours?: number },
): Promise<void> {
  const patch = omitUndefined({
    autoSyncEnabled: settings.autoSyncEnabled,
    autoSyncIntervalHours: settings.autoSyncIntervalHours,
    updatedAt: new Date().toISOString(),
  });

  const existing = readLocalFallback(userId);
  if (existing) {
    Object.assign(existing, patch);
    writeLocalFallback(userId, existing);
  }

  if (isFirebaseAdminConfigured() && !isInQuotaCooldown()) {
    try {
      const db = getAdminFirestore();
      await db.collection(COLLECTION_NAME).doc(userId).set(patch, { merge: true });
    } catch (err) {
      handleFirestoreWriteError("Failed updating Gmail auto-sync settings in Firestore", err);
    }
  }
}

export async function updateLastSync(userId: string): Promise<void> {
  const now = new Date().toISOString();
  const existing = readLocalFallback(userId);
  if (existing) {
    existing.lastSyncAt = now;
    writeLocalFallback(userId, existing);
  }

  if (isFirebaseAdminConfigured()) {
    try {
      const db = getAdminFirestore();
      await db.collection(COLLECTION_NAME).doc(userId).set({ lastSyncAt: now }, { merge: true });
    } catch {
      // Safe fallback
    }
  }
}

export async function removeGmailAccount(userId: string): Promise<void> {
  deleteLocalFallback(userId);

  if (isFirebaseAdminConfigured()) {
    try {
      const db = getAdminFirestore();
      await db.collection(COLLECTION_NAME).doc(userId).delete();
    } catch {
      // Safe fallback
    }
  }
}

export async function getGmailStatus(userId: string): Promise<GmailConnectionStatus> {
  const acc = await getStoredGmailAccount(userId);
  if (!acc || !acc.refreshToken) {
    return { connected: false };
  }
  return {
    connected: true,
    email: acc.email,
    lastSyncAt: acc.lastSyncAt || null,
    expiresAt: acc.expiresAt || null,
    autoSyncEnabled: acc.autoSyncEnabled ?? true,
    autoSyncIntervalHours: acc.autoSyncIntervalHours ?? GMAIL_DEFAULTS.AUTO_SYNC_INTERVAL_HOURS,
  };
}
