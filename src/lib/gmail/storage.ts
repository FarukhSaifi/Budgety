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

// In-memory fallback for local dev when Firebase Admin is not configured with service account
const localMemoryStore = new Map<string, StoredGmailAccount>();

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
  if (isFirebaseAdminConfigured()) {
    try {
      const db = getAdminFirestore();
      const snap = await db.collection(COLLECTION_NAME).doc(userId).get();
      if (snap.exists) {
        return snap.data() as StoredGmailAccount;
      }
    } catch (err) {
      console.error("[gmail/storage] Failed reading existing account for merge:", err);
    }
  }

  return localMemoryStore.get(userId) || null;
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

  localMemoryStore.set(userId, payload);

  if (isFirebaseAdminConfigured()) {
    const db = getAdminFirestore();
    await db.collection(COLLECTION_NAME).doc(userId).set(payload, { merge: true });
  }
}

export async function getStoredGmailAccount(userId: string): Promise<StoredGmailAccount | null> {
  if (isFirebaseAdminConfigured()) {
    try {
      const db = getAdminFirestore();
      const snap = await db.collection(COLLECTION_NAME).doc(userId).get();
      if (snap.exists) {
        return snap.data() as StoredGmailAccount;
      }
    } catch (err) {
      console.error("[gmail/storage] Failed reading Gmail account from Firestore:", err);
    }
  }

  return localMemoryStore.get(userId) || null;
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

  const existing = localMemoryStore.get(userId);
  if (existing) {
    Object.assign(existing, patch);
  }

  if (isFirebaseAdminConfigured()) {
    const db = getAdminFirestore();
    await db.collection(COLLECTION_NAME).doc(userId).set(patch, { merge: true });
  }
}

export async function updateLastSync(userId: string): Promise<void> {
  const now = new Date().toISOString();
  const existing = localMemoryStore.get(userId);
  if (existing) {
    existing.lastSyncAt = now;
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
  localMemoryStore.delete(userId);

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
