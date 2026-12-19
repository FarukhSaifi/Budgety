import { FIRESTORE_COLLECTIONS } from "@constants/firestore";

import type { DuplicateCheckable } from "@utils/duplicateDetection";

import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/firebaseAdmin";

/**
 * Load the signed-in user's full ledger for duplicate checks.
 * Bound to the verified uid — never trust a client-supplied id alone.
 * Returns null when Admin Firestore is unavailable so the caller can fall back.
 */
export async function loadOwnedLedgerForDedupe(userId: string): Promise<DuplicateCheckable[] | null> {
  const uid = userId.trim();
  if (!uid || !isFirebaseAdminConfigured()) return null;

  try {
    const snap = await getAdminFirestore()
      .collection(FIRESTORE_COLLECTIONS.TRANSACTIONS)
      .where("userId", "==", uid)
      .get();

    return snap.docs.map((doc) => {
      const data = doc.data();
      const title = String(data.title ?? data.description ?? "");
      return {
        date: String(data.date ?? ""),
        type: data.type === "income" ? "income" : "expense",
        amount: Number(data.amount) || 0,
        title,
        description: title,
        sourceMessageId: data.sourceMessageId != null ? String(data.sourceMessageId) : undefined,
        sourceAttachmentId: data.sourceAttachmentId != null ? String(data.sourceAttachmentId) : undefined,
        cardLast4: data.cardLast4 != null ? String(data.cardLast4) : undefined,
      };
    });
  } catch {
    return null;
  }
}
