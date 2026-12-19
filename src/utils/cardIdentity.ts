/**
 * Extract issuer + last-4 card identity from bank alert / statement email text.
 */

export type CardKind = "credit" | "debit" | "bank";

export interface CardIdentity {
  cardIssuer: string | null;
  cardLast4: string | null;
  cardKind: CardKind | null;
}

const ISSUER_PATTERNS: Array<{ match: RegExp; issuer: string }> = [
  { match: /amazon\s*pay\s*icici|icici/i, issuer: "ICICI" },
  { match: /flipkart\s*axis|axis\s*bank|axis\b/i, issuer: "Axis" },
  { match: /pvr\s*inox\s*kotak|kotak/i, issuer: "Kotak" },
  { match: /idfc\s*first|idfc/i, issuer: "IDFC FIRST" },
  { match: /\bindus(?:ind)?(?:\s*bank)?\b/i, issuer: "IndusInd" },
  { match: /sbi\s*card|simplysave|sbicard/i, issuer: "SBI Card" },
  { match: /american\s*express|amex/i, issuer: "Amex" },
  { match: /hdfc/i, issuer: "HDFC" },
  { match: /yes\s*bank/i, issuer: "Yes Bank" },
  { match: /rbl/i, issuer: "RBL" },
  { match: /onecard/i, issuer: "OneCard" },
  { match: /\buni\b|uni\.cards/i, issuer: "Uni" },
  { match: /hsbc/i, issuer: "HSBC" },
  { match: /standard\s*chartered|stanchart/i, issuer: "StanChart" },
];

const LAST4_PATTERNS = [
  /(?:XX|X{2,}|\*{2,}|\u2022{2,}|ending\s+(?:in\s+)?)(\d{4})\b/i,
  /(?:card|a\/c|account|acct)(?:\s*(?:no\.?|number|#))?\s*(?:XX|X{2,}|\*{2,})?(\d{4})\b/i,
  /\b(?:XXXX[-\s]*)(\d{4})\b/i,
];

export function extractCardIdentity(...textParts: Array<string | null | undefined>): CardIdentity {
  const text = textParts.filter(Boolean).join(" ");
  if (!text.trim()) {
    return { cardIssuer: null, cardLast4: null, cardKind: null };
  }

  let cardIssuer: string | null = null;
  for (const row of ISSUER_PATTERNS) {
    if (row.match.test(text)) {
      cardIssuer = row.issuer;
      break;
    }
  }

  let cardLast4: string | null = null;
  for (const pattern of LAST4_PATTERNS) {
    const m = text.match(pattern);
    if (m?.[1]) {
      cardLast4 = m[1];
      break;
    }
  }

  let cardKind: CardKind | null = null;
  if (/debit\s*card/i.test(text)) cardKind = "debit";
  else if (/credit\s*card|sbi\s*card|amex|american\s*express|onecard|first\s*select/i.test(text))
    cardKind = "credit";
  else if (/account\s*statement|savings|a\/c\s*(?:xx|x{2,})|\baccount\b.*statement/i.test(text))
    cardKind = "bank";
  else if (cardIssuer || cardLast4) cardKind = "credit";

  return { cardIssuer, cardLast4, cardKind };
}

/** Display label e.g. "ICICI Credit •••• 5007". */
export function formatCardLabel(
  cardIssuer?: string | null,
  cardLast4?: string | null,
  cardKind?: CardKind | null,
): string | null {
  const issuer = (cardIssuer || "").trim();
  const last4 = (cardLast4 || "").trim();
  if (!issuer && !last4) return null;
  const kindLabel =
    cardKind === "debit" ? "Debit" : cardKind === "bank" ? "Account" : cardKind === "credit" ? "Credit" : null;
  const head = [issuer || null, kindLabel].filter(Boolean).join(" ");
  if (last4) return `${head || "Card"} •••• ${last4}`;
  return head || null;
}

export function withCardIdentity<T extends Record<string, unknown>>(
  row: T,
  ...textParts: Array<string | null | undefined>
): T & CardIdentity {
  const existingIssuer = typeof row.cardIssuer === "string" ? row.cardIssuer : null;
  const existingLast4 = typeof row.cardLast4 === "string" ? row.cardLast4 : null;
  const existingKind =
    row.cardKind === "credit" || row.cardKind === "debit" || row.cardKind === "bank"
      ? row.cardKind
      : null;
  if (existingIssuer && existingLast4 && existingKind) {
    return {
      ...row,
      cardIssuer: existingIssuer,
      cardLast4: existingLast4,
      cardKind: existingKind,
    };
  }
  const extracted = extractCardIdentity(...textParts);
  return {
    ...row,
    cardIssuer: existingIssuer || extracted.cardIssuer,
    cardLast4: existingLast4 || extracted.cardLast4,
    cardKind: existingKind || extracted.cardKind,
  };
}
