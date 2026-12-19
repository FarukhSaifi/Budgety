import { CARD_IDENTITY_BANK_CHIP_CLASS, IMPORT_BANK_CHIP_CLASS } from "@constants";

import { extractCardIdentity } from "@utils/cardIdentity";

function compactKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const IMPORT_BANK_MATCHERS = Object.entries(IMPORT_BANK_CHIP_CLASS).filter(([name]) => name !== "fallback");

const CARD_IDENTITY_MATCHERS = (
  Object.keys(CARD_IDENTITY_BANK_CHIP_CLASS) as Array<keyof typeof CARD_IDENTITY_BANK_CHIP_CLASS>
)
  .filter((name) => name !== "fallback")
  .map((name) => ({ name, key: compactKey(name) }))
  .sort((a, b) => b.key.length - a.key.length);

/** Resolve a vivid chip class for a bank/issuer label. */
export function importBankChipClass(bankLabel?: string | null): string {
  const key = compactKey(bankLabel || "");
  if (!key) return IMPORT_BANK_CHIP_CLASS.fallback;
  const match = IMPORT_BANK_MATCHERS.find(([name]) => key.includes(name));
  return match?.[1] ?? IMPORT_BANK_CHIP_CLASS.fallback;
}

/** Bank/card identity theme for unlock file-name chips. */
export function importCardIdentityBankChipClass(bankLabel?: string | null): string {
  const label = (bankLabel || "").trim();
  if (!label) return CARD_IDENTITY_BANK_CHIP_CLASS.fallback;

  const issuer = extractCardIdentity(label).cardIssuer;
  if (issuer && issuer in CARD_IDENTITY_BANK_CHIP_CLASS) {
    return CARD_IDENTITY_BANK_CHIP_CLASS[issuer as keyof typeof CARD_IDENTITY_BANK_CHIP_CLASS];
  }
  if (label in CARD_IDENTITY_BANK_CHIP_CLASS) {
    return CARD_IDENTITY_BANK_CHIP_CLASS[label as keyof typeof CARD_IDENTITY_BANK_CHIP_CLASS];
  }

  const key = compactKey(label);
  const match = CARD_IDENTITY_MATCHERS.find((entry) => key.includes(entry.key));
  return match ? CARD_IDENTITY_BANK_CHIP_CLASS[match.name] : CARD_IDENTITY_BANK_CHIP_CLASS.fallback;
}
