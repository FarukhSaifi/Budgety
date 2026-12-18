/** Best-effort statement period from email subject or PDF filename. */
export function extractStatementPeriod(
  ...textParts: Array<string | null | undefined>
): string | null {
  const corpus = textParts.filter(Boolean).join(" \n ");
  if (!corpus.trim()) return null;

  const rangePatterns = [
    /period\s+([0-9]{1,2}[-/ ][A-Za-z]{3}[-/ ][0-9]{2,4})\s+to\s+([0-9]{1,2}[-/ ][A-Za-z]{3}[-/ ][0-9]{2,4})/i,
    /from\s+([A-Za-z]+\s+\d{1,2},?\s+\d{4})\s+to\s+([A-Za-z]+\s+\d{1,2},?\s+\d{4})/i,
    /(\d{1,2}\s+[A-Za-z]+\s+\d{4})\s+to\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})/i,
    /([0-9]{2}[-/][0-9]{2}[-/][0-9]{2,4})\s+to\s+([0-9]{2}[-/][0-9]{2}[-/][0-9]{2,4})/i,
  ];

  for (const re of rangePatterns) {
    const m = corpus.match(re);
    if (m?.[1] && m[2]) return `${m[1].trim()} – ${m[2].trim()}`;
  }

  // IndusInd-style filename tail: DDMMYYYYDDMMYYYY
  const compact = corpus.match(/(\d{2})(\d{2})(\d{4})(\d{2})(\d{2})(\d{4})(?=\.pdf\b|$)/i);
  if (compact) {
    const [, d1, m1, y1, d2, m2, y2] = compact;
    return `${d1}/${m1}/${y1} – ${d2}/${m2}/${y2}`;
  }

  return null;
}

export type ImportSourceChip = {
  key: "bank" | "card" | "period" | "file";
  label: string;
};

/**
 * Build preview chips: bank → card → period → filename (filename last / optional clutter).
 */
export function buildImportSourceChips(input: {
  cardIssuer?: string | null;
  cardLast4?: string | null;
  cardKind?: "credit" | "debit" | "bank" | null;
  statementPeriod?: string | null;
  sourceFileName?: string | null;
  bankLabel?: string | null;
}): ImportSourceChip[] {
  const chips: ImportSourceChip[] = [];

  const bank = (input.bankLabel || input.cardIssuer || "").trim();
  if (bank) chips.push({ key: "bank", label: bank });

  const last4 = String(input.cardLast4 || "").trim();
  if (last4) {
    const kind =
      input.cardKind === "credit"
        ? "Card"
        : input.cardKind === "debit"
          ? "Debit"
          : "Card";
    // Prefer compact card chip when bank is already shown.
    chips.push({
      key: "card",
      label: bank ? `${kind} •••• ${last4}` : `•••• ${last4}`,
    });
  }

  const period = (input.statementPeriod || "").trim();
  if (period) chips.push({ key: "period", label: period });

  const file = (input.sourceFileName || "").trim();
  if (file && file !== "Gmail" && !/^Automate from Gmail/i.test(file)) {
    const short = file.length > 28 ? `${file.slice(0, 25)}…` : file;
    chips.push({ key: "file", label: short });
  }

  return chips;
}
