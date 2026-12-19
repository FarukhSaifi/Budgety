import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

import { FIREBASE_ADMIN_ENV } from "@constants/admin";

/**
 * Server-only Firebase Admin (Auth). Used by `/api/admin/*` routes.
 *
 * Credentials (pick one path):
 * 1. Service account: FIREBASE_ADMIN_PROJECT_ID + CLIENT_EMAIL + PRIVATE_KEY
 * 2. Auth emulator: FIREBASE_AUTH_EMULATOR_HOST + NEXT_PUBLIC_FIREBASE_PROJECT_ID
 *    (no service account required)
 */
function resolveProjectId(): string | undefined {
  return (
    process.env[FIREBASE_ADMIN_ENV.PROJECT_ID]?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    undefined
  );
}

function resolvePrivateKey(): string | undefined {
  const raw = process.env[FIREBASE_ADMIN_ENV.PRIVATE_KEY];
  if (!raw?.trim()) return undefined;
  // Vercel / .env often store newlines as literal `\n`.
  return raw.replace(/\\n/g, "\n");
}

function isAdminConfigured(): boolean {
  if (process.env.FIREBASE_AUTH_EMULATOR_HOST?.trim()) {
    return Boolean(resolveProjectId());
  }
  return Boolean(resolveProjectId() && process.env[FIREBASE_ADMIN_ENV.CLIENT_EMAIL]?.trim() && resolvePrivateKey());
}

const globalForAdmin = globalThis as typeof globalThis & {
  __budgetyFirebaseAdminApp?: App;
  __budgetyFirebaseAdminAuth?: Auth;
  __budgetyFirebaseAdminFirestore?: Firestore;
};

export function getFirebaseAdminApp(): App {
  if (globalForAdmin.__budgetyFirebaseAdminApp) return globalForAdmin.__budgetyFirebaseAdminApp;
  if (getApps().length > 0) {
    globalForAdmin.__budgetyFirebaseAdminApp = getApps()[0]!;
    return globalForAdmin.__budgetyFirebaseAdminApp;
  }

  if (!isAdminConfigured()) {
    throw new Error("FIREBASE_ADMIN_NOT_CONFIGURED");
  }

  const projectId = resolveProjectId()!;
  const emulatorHost = process.env.FIREBASE_AUTH_EMULATOR_HOST?.trim();

  globalForAdmin.__budgetyFirebaseAdminApp = emulatorHost
    ? initializeApp({ projectId })
    : initializeApp({
        credential: cert({
          projectId,
          clientEmail: process.env[FIREBASE_ADMIN_ENV.CLIENT_EMAIL]!.trim(),
          privateKey: resolvePrivateKey()!,
        }),
        projectId,
      });
  return globalForAdmin.__budgetyFirebaseAdminApp;
}

export function getAdminAuth(): Auth {
  if (!globalForAdmin.__budgetyFirebaseAdminAuth) {
    globalForAdmin.__budgetyFirebaseAdminAuth = getAuth(getFirebaseAdminApp());
  }
  return globalForAdmin.__budgetyFirebaseAdminAuth;
}

export function getAdminFirestore(): Firestore {
  if (!globalForAdmin.__budgetyFirebaseAdminFirestore) {
    globalForAdmin.__budgetyFirebaseAdminFirestore = getFirestore(getFirebaseAdminApp());
  }
  return globalForAdmin.__budgetyFirebaseAdminFirestore;
}

export function isFirebaseAdminConfigured(): boolean {
  try {
    return isAdminConfigured();
  } catch {
    return false;
  }
}
