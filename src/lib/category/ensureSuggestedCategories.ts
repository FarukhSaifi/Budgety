import { ERROR_MESSAGES } from "@constants";

import { DEFAULT_CATEGORY_COLOR, FIRESTORE_COLLECTIONS } from "@constants/firestore";

import { builtInCategoriesForType, resolveCategoryName } from "@utils/categoryNormalize";

import { getAdminFirestore, isFirebaseAdminConfigured } from "@/lib/firebaseAdmin";
import type { TransactionType } from "@/types";

export interface SuggestedCategoryLink {
  category: string;
  type: TransactionType;
  created: boolean;
}

type CatalogExtras = { income: string[]; expense: string[] };

function catalogKey(type: TransactionType, name: string): string {
  return `${type}:${name.toLowerCase()}`;
}

function builtInKeys(): Set<string> {
  const keys = new Set<string>();
  for (const type of ["income", "expense"] as const) {
    for (const name of builtInCategoriesForType(type)) {
      keys.add(catalogKey(type, name));
    }
  }
  return keys;
}

const BUILT_IN_KEYS = builtInKeys();

function linkSuggestions(
  suggestions: Array<{ category: string; type: TransactionType }>,
  extras: CatalogExtras,
  known: Set<string>,
): { links: SuggestedCategoryLink[]; toCreate: SuggestedCategoryLink[] } {
  const links: SuggestedCategoryLink[] = [];
  const toCreate: SuggestedCategoryLink[] = [];

  for (const row of suggestions) {
    const category = resolveCategoryName(row.type, row.category, extras[row.type]).category;
    const key = catalogKey(row.type, category);
    if (!category || known.has(key)) {
      links.push({ category, type: row.type, created: false });
      continue;
    }
    known.add(key);
    extras[row.type].push(category);
    const created = { category, type: row.type, created: true };
    links.push(created);
    toCreate.push(created);
  }

  return { links, toCreate };
}

/**
 * Persist suggested categories that are not already in the user's Firestore catalog.
 * Always binds writes to the authenticated `userId`.
 */
export async function ensureSuggestedCategoriesForUser(
  userId: string,
  suggestions: Array<{ category: string; type: TransactionType }>,
): Promise<SuggestedCategoryLink[]> {
  const uid = userId.trim();
  if (!uid) {
    throw new Error(ERROR_MESSAGES.SUGGEST_CATEGORY_CREATE_FAILED);
  }

  const extras: CatalogExtras = { income: [], expense: [] };
  const known = new Set(BUILT_IN_KEYS);
  const allBuiltIn = suggestions.every(
    (row) => !resolveCategoryName(row.type, row.category).isNew,
  );
  if (allBuiltIn || !isFirebaseAdminConfigured()) {
    return linkSuggestions(suggestions, extras, known).links;
  }

  try {
    const db = getAdminFirestore();
    const snap = await db.collection(FIRESTORE_COLLECTIONS.CATEGORIES).where("userId", "==", uid).get();
    for (const doc of snap.docs) {
      const data = doc.data() ?? {};
      const name = String(data.name ?? "").trim();
      if (!name) continue;
      const type: TransactionType = data.type === "income" ? "income" : "expense";
      extras[type].push(name);
      known.add(catalogKey(type, name));
    }

    const { links, toCreate } = linkSuggestions(suggestions, extras, known);
    if (toCreate.length === 0) return links;

    const createdAt = new Date().toISOString();
    const batch = db.batch();
    for (const row of toCreate) {
      batch.set(db.collection(FIRESTORE_COLLECTIONS.CATEGORIES).doc(), {
        userId: uid,
        name: row.category,
        type: row.type,
        color: DEFAULT_CATEGORY_COLOR,
        isDefault: false,
        createdAt,
      });
    }
    await batch.commit();
    return links;
  } catch {
    throw new Error(ERROR_MESSAGES.SUGGEST_CATEGORY_CREATE_FAILED);
  }
}
