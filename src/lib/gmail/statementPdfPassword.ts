/**
 * Server-only statement PDF unlock passwords.
 *
 * Priority:
 * 1) Explicit request override (manual unlock)
 * 2) Static env passwords (optional shared overrides)
 * 3) Per-email derived candidates from that statement's password-format
 *    instructions + holder profile (name/DOB) — never one global password
 *    applied blindly to every bank.
 *
 * Never expose secret values to the client — only a boolean "configured" flag.
 */

import { BANK_PASSWORD_HINT_DEFAULTS, GMAIL_DEFAULTS, PDF_PASSWORD_HINT_PATTERNS } from "@constants";

import { extractCardIdentity } from "@utils/cardIdentity";

import { isPdfPasswordError, isPdfPasswordException } from "@/lib/statement/pdfPasswordError";

const PRIMARY_ENV = "GMAIL_STATEMENT_PDF_PASSWORD";
const LIST_ENV = "GMAIL_STATEMENT_PDF_PASSWORDS";
const HOLDER_NAME_ENV = "GMAIL_STATEMENT_HOLDER_NAME";
const HOLDER_DOB_ENV = "GMAIL_STATEMENT_HOLDER_DOB";
const HOLDER_PAN_ENV = "GMAIL_STATEMENT_HOLDER_PAN";
const HOLDER_CARD_LAST4_ENV = "GMAIL_STATEMENT_CARD_LAST4";

/** Default holder used when env is unset (local Gmail unlock retries). */
export const DEFAULT_STATEMENT_HOLDER = {
  fullName: "Farukh",
  dobIso: "1995-02-27",
} as const;

export type StatementPdfPasswordRuleId =
  | "request"
  | "env"
  | "name4_dob_ddmm"
  | "name5_dob_ddmm"
  | "name4_dob_ddmmyyyy"
  | "name4_dob_ddmmyy"
  | "name4_dob_alpha"
  | "initials_dob_ddmm"
  | "dob_ddmmyyyy"
  | "dob_ddmmyyyy_card_last4"
  | "name4_card_last4"
  | "dob_ddmmyy"
  | "dob_ddmm"
  | "dob_yyyymmdd"
  | "dob_dashed"
  | "dob_slashed"
  | "dob_alpha"
  | "pan_prefix"
  | "unknown";

/**
 * Proven per-bank unlock approaches from successful unlocks.
 * Stores derivation approaches (not raw passwords). Each bank may remember
 * multiple working patterns in success order — tried first, then every other
 * pattern is still attempted.
 *
 * Seed + runtime learnings live in `bankKnownPasswordApproaches.json`.
 * Example: IndusInd → lowercase first-4-of-name + DOB DDMM → faru2702.
 */
export type BankKnownPasswordApproach = {
  /** PDF_PASSWORD_HINT_PATTERNS id used to build candidates. */
  patternId: string;
  /** Preferred rule within that pattern (tried first). */
  preferredRuleId: StatementPdfPasswordRuleId;
  /** Name-letter casing for name+DOB combos. */
  nameCase: "lower" | "upper";
};

/** In-repo seed (also mirrored in bankKnownPasswordApproaches.json). */
export const BANK_KNOWN_PASSWORD_APPROACHES_SEED: Record<string, BankKnownPasswordApproach[]> = {
  IndusInd: [
    {
      patternId: "name_plus_dob_ddmm",
      preferredRuleId: "name4_dob_ddmm",
      nameCase: "lower",
    },
  ],
  Axis: [
    {
      patternId: "name_plus_dob_ddmm",
      preferredRuleId: "name4_dob_ddmm",
      nameCase: "upper",
    },
  ],
  IDFC: [
    {
      patternId: "dob_ddmm",
      preferredRuleId: "dob_ddmm",
      nameCase: "lower",
    },
  ],
  SBI: [
    {
      patternId: "dob_ddmmyyyy_card_last4",
      preferredRuleId: "dob_ddmmyyyy_card_last4",
      nameCase: "lower",
    },
  ],
};

/** @deprecated Use lookupKnownBankApproaches — kept as alias of merged map for callers. */
export let BANK_KNOWN_PASSWORD_APPROACHES: Record<string, BankKnownPasswordApproach[]> = {
  ...BANK_KNOWN_PASSWORD_APPROACHES_SEED,
};

export interface StatementHolderProfile {
  fullName: string;
  firstName: string;
  lastName: string;
  /** DD */
  day: string;
  /** MM */
  month: string;
  /** YYYY */
  year: string;
  /** YY */
  yearShort: string;
  /** Short month name e.g. Feb */
  monthShort: string;
  /** Optional PAN for pan_* rules */
  pan?: string;
  /** Optional card last-4 digits (from GMAIL_STATEMENT_CARD_LAST4 or email) for card_last4 rules */
  cardLast4s?: string[];
}

export interface DerivedPdfPasswordCandidate {
  password: string;
  ruleId: StatementPdfPasswordRuleId;
  /** Pattern id from PDF_PASSWORD_HINT_PATTERNS or bank default. */
  sourcePatternId?: string;
}

export interface DeriveStatementPdfPasswordInput {
  requestPassword?: string | null;
  subject?: string | null;
  snippet?: string | null;
  bodyText?: string | null;
  bodyHtml?: string | null;
  passwordHint?: string | null;
  bankLabel?: string | null;
  filename?: string | null;
  /** Optional explicit card last-4 digits for this statement. */
  cardLast4?: string | null;
  /** When true, skip broad cross-bank fallbacks (prefer email-detected rules only). */
  emailSpecificOnly?: boolean;
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

function uniqueCandidates(values: DerivedPdfPasswordCandidate[]): DerivedPdfPasswordCandidate[] {
  const out: DerivedPdfPasswordCandidate[] = [];
  const seen = new Set<string>();
  for (const row of values) {
    const password = row.password?.trim();
    if (!password || seen.has(password)) continue;
    seen.add(password);
    out.push({ ...row, password });
  }
  return out;
}

function lettersOnly(value: string): string {
  return value.replace(/[^A-Za-z]/g, "");
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parse DOB from env. Accepts YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, DDMMYYYY.
 */
export function parseHolderDob(
  raw: string | undefined | null,
): Omit<StatementHolderProfile, "fullName" | "firstName" | "lastName" | "pan"> | null {
  const v = (raw || "").trim();
  if (!v) return null;

  let day = "";
  let month = "";
  let year = "";

  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    year = iso[1]!;
    month = iso[2]!;
    day = iso[3]!;
  } else {
    const dmy = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
    if (dmy) {
      day = dmy[1]!.padStart(2, "0");
      month = dmy[2]!.padStart(2, "0");
      year = dmy[3]!;
    } else {
      const compact = v.match(/^(\d{2})(\d{2})(\d{4})$/);
      if (compact) {
        day = compact[1]!;
        month = compact[2]!;
        year = compact[3]!;
      }
    }
  }

  if (!day || !month || !year) return null;
  const d = Number(day);
  const m = Number(month);
  const y = Number(year);
  if (d < 1 || d > 31 || m < 1 || m > 12 || y < 1900 || y > 2100) return null;

  return {
    day: String(d).padStart(2, "0"),
    month: String(m).padStart(2, "0"),
    year: String(y),
    yearShort: String(y).slice(-2),
    monthShort: MONTH_SHORT[m - 1]!,
  };
}

export function loadStatementHolderProfile(): StatementHolderProfile | null {
  const fullName =
    process.env[HOLDER_NAME_ENV]?.trim() || DEFAULT_STATEMENT_HOLDER.fullName;
  const dob =
    parseHolderDob(process.env[HOLDER_DOB_ENV]) ||
    parseHolderDob(DEFAULT_STATEMENT_HOLDER.dobIso);
  if (!fullName || !dob) return null;

  const parts = fullName.split(/\s+/).filter(Boolean);
  const firstName = parts[0] || fullName;
  const lastName = parts.length > 1 ? parts[parts.length - 1]! : "";
  const pan = process.env[HOLDER_PAN_ENV]?.trim() || undefined;
  const cardLast4s = (process.env[HOLDER_CARD_LAST4_ENV] || "")
    .split(",")
    .map((v) => v.replace(/\D/g, "").slice(-4))
    .filter((v) => v.length === 4);

  return {
    fullName,
    firstName,
    lastName,
    ...dob,
    ...(pan ? { pan } : {}),
    ...(cardLast4s.length ? { cardLast4s } : {}),
  };
}

function buildEmailCorpus(input?: DeriveStatementPdfPasswordInput): string {
  const parts = [
    input?.subject,
    input?.snippet,
    input?.bodyText,
    input?.bodyHtml ? stripHtml(input.bodyHtml) : "",
    input?.passwordHint,
    input?.filename,
    input?.bankLabel,
  ].filter(Boolean);
  return parts.join("\n").slice(0, GMAIL_DEFAULTS.PASSWORD_HINT_SCAN_CHARS);
}

/**
 * Detect password-format pattern ids from this specific email's text.
 * Order preserves PDF_PASSWORD_HINT_PATTERNS specificity (more specific first).
 */
export function detectPasswordPatternIdsFromEmail(corpus: string): string[] {
  const scan = corpus.slice(0, GMAIL_DEFAULTS.PASSWORD_HINT_SCAN_CHARS);
  const ids: string[] = [];
  for (const entry of PDF_PASSWORD_HINT_PATTERNS) {
    if (entry.matchers.some((re) => re.test(scan))) ids.push(entry.id);
  }
  return ids;
}

function loadPersistedBankApproaches(): Record<string, BankKnownPasswordApproach[]> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const persisted = require("./bankKnownPasswordApproaches.json") as Record<
      string,
      BankKnownPasswordApproach[]
    >;
    return persisted && typeof persisted === "object" ? persisted : {};
  } catch {
    return {};
  }
}

function mergeBankApproaches(
  seed: Record<string, BankKnownPasswordApproach[]>,
  persisted: Record<string, BankKnownPasswordApproach[]>,
): Record<string, BankKnownPasswordApproach[]> {
  const out: Record<string, BankKnownPasswordApproach[]> = {};
  const banks = new Set([...Object.keys(seed), ...Object.keys(persisted)]);
  for (const bank of banks) {
    const merged: BankKnownPasswordApproach[] = [];
    const seen = new Set<string>();
    for (const approach of [...(seed[bank] || []), ...(persisted[bank] || [])]) {
      const key = `${approach.patternId}|${approach.preferredRuleId}|${approach.nameCase}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(approach);
    }
    if (merged.length) out[bank] = merged;
  }
  return out;
}

BANK_KNOWN_PASSWORD_APPROACHES = mergeBankApproaches(
  BANK_KNOWN_PASSWORD_APPROACHES_SEED,
  loadPersistedBankApproaches(),
);

function splitEnvPasswords(...rawValues: Array<string | undefined>): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of rawValues) {
    const cleaned = (raw || "").trim().replace(/^["']|["']$/g, "");
    if (!cleaned) continue;
    for (const part of cleaned.split(",")) {
      const password = part.trim().replace(/^["']|["']$/g, "");
      if (!password || seen.has(password)) continue;
      seen.add(password);
      out.push(password);
    }
  }
  return out;
}

function normalizeBankKey(bankLabel?: string | null): string | null {
  const label = (bankLabel || "").trim();
  if (!label) return null;
  const lower = label.toLowerCase();
  // "Indus", "Indus Bank", and "IndusInd" all share the same statement PDF rule.
  if (lower.includes("indus")) return "IndusInd";
  // Exact chip match first (e.g. "IndusInd"), then substring for variants.
  if (BANK_KNOWN_PASSWORD_APPROACHES[label]) return label;
  for (const key of Object.keys(BANK_KNOWN_PASSWORD_APPROACHES)) {
    if (lower.includes(key.toLowerCase())) return key;
  }
  return label;
}

function lookupKnownBankApproaches(bankLabel?: string | null): BankKnownPasswordApproach[] {
  const key = normalizeBankKey(bankLabel);
  if (!key) return [];
  return BANK_KNOWN_PASSWORD_APPROACHES[key] ?? [];
}

function candidateFromKnownApproach(
  approach: BankKnownPasswordApproach,
  profile: StatementHolderProfile,
): DerivedPdfPasswordCandidate[] {
  const name4Raw = lettersOnly(profile.firstName).slice(0, 4);
  const name4 = approach.nameCase === "lower" ? name4Raw.toLowerCase() : name4Raw.toUpperCase();
  const ddmm = `${profile.day}${profile.month}`;

  if (approach.preferredRuleId === "name4_dob_ddmm") {
    return [
      {
        password: `${name4}${ddmm}`,
        ruleId: "name4_dob_ddmm",
        sourcePatternId: approach.patternId,
      },
    ];
  }
  if (approach.preferredRuleId === "dob_ddmm") {
    return [
      {
        password: ddmm,
        ruleId: "dob_ddmm",
        sourcePatternId: approach.patternId,
      },
    ];
  }
  if (approach.preferredRuleId === "dob_ddmmyyyy_card_last4") {
    const last4s = profile.cardLast4s ?? [];
    return last4s.map((last4) => ({
      password: `${profile.day}${profile.month}${profile.year}${last4}`,
      ruleId: "dob_ddmmyyyy_card_last4",
      sourcePatternId: approach.patternId,
    }));
  }
  if (approach.preferredRuleId === "dob_ddmmyyyy") {
    return [
      {
        password: `${profile.day}${profile.month}${profile.year}`,
        ruleId: "dob_ddmmyyyy",
        sourcePatternId: approach.patternId,
      },
    ];
  }
  if (approach.preferredRuleId === "dob_ddmmyy") {
    return [
      {
        password: `${profile.day}${profile.month}${profile.yearShort}`,
        ruleId: "dob_ddmmyy",
        sourcePatternId: approach.patternId,
      },
    ];
  }
  return candidatesForPattern(approach.patternId, profile).filter(
    (c) => c.ruleId === approach.preferredRuleId,
  );
}

/**
 * Known-good candidates for a bank (all remembered approaches, success order).
 * Placed ahead of broader pattern expansions.
 */
function candidatesForKnownBankApproaches(
  bankLabel: string | null | undefined,
  profile: StatementHolderProfile,
): DerivedPdfPasswordCandidate[] {
  const approaches = lookupKnownBankApproaches(bankLabel);
  const out: DerivedPdfPasswordCandidate[] = [];
  for (const approach of approaches) {
    out.push(...candidateFromKnownApproach(approach, profile));
  }
  return out;
}

function bankDefaultPatternIds(bankLabel?: string | null): string[] {
  const label = (bankLabel || "").trim();
  if (!label) return [];
  // Known successful pattern ids first (may be multiple).
  const knownIds = lookupKnownBankApproaches(label).map((a) => a.patternId);

  const entry = BANK_PASSWORD_HINT_DEFAULTS[normalizeBankKey(label) || label];
  let defaults: string[] = [];
  if (!entry) {
    const lower = label.toLowerCase();
    if (lower.includes("indus")) defaults = ["name_plus_dob_ddmm"];
    else if (lower.includes("icici")) defaults = ["name_plus_dob_ddmm"];
    else if (lower.includes("idfc")) defaults = ["dob_ddmm", "dob_ddmmyyyy", "dob_generic"];
    else if (lower.includes("sbi")) defaults = ["dob_ddmmyyyy_card_last4", "dob_ddmmyyyy", "dob_generic", "name_plus_dob_ddmm"];
    else if (lower.includes("hdfc")) defaults = ["dob_ddmmyyyy", "dob_generic"];
    else if (lower.includes("axis")) defaults = ["name_plus_dob_ddmm", "dob_ddmmyyyy"];
    else if (lower.includes("kotak")) defaults = ["name_plus_dob_ddmm", "dob_ddmmyyyy"];
  } else if (/name/i.test(entry.hint) && /ddmm/i.test(entry.hint)) {
    defaults = ["name_plus_dob_ddmm"];
  } else if (/ddmmyyyy/i.test(entry.hint)) {
    defaults = ["dob_ddmmyyyy"];
  } else {
    defaults = ["dob_generic"];
  }

  return [...knownIds, ...defaults];
}

function inferNameCase(password: string, profile: StatementHolderProfile): "lower" | "upper" {
  const name4 = lettersOnly(profile.firstName).slice(0, 4);
  if (!name4) return "lower";
  if (password.includes(name4.toLowerCase())) return "lower";
  if (password.includes(name4.toUpperCase())) return "upper";
  return "lower";
}

/**
 * Persist a successful bank→pattern approach (prepended if new).
 * Writes `bankKnownPasswordApproaches.json` so future unlocks try it first.
 */
export async function rememberBankPasswordApproach(input: {
  bankLabel?: string | null;
  ruleId?: string | null;
  patternId?: string | null;
  password?: string | null;
}): Promise<void> {
  const bank = (input.bankLabel || "").trim();
  const ruleId = (input.ruleId || "").trim() as StatementPdfPasswordRuleId;
  if (!bank || !ruleId || ruleId === "request" || ruleId === "env" || ruleId === "unknown") return;

  const profile = loadStatementHolderProfile();
  const patternId =
    (input.patternId || "").trim() ||
    (ruleId.startsWith("name") ? "name_plus_dob_ddmm" : ruleId.startsWith("dob") ? "dob_generic" : "dob_generic");
  const nameCase =
    input.password && profile ? inferNameCase(input.password, profile) : ("lower" as const);

  const approach: BankKnownPasswordApproach = {
    patternId,
    preferredRuleId: ruleId,
    nameCase,
  };
  const approachKey = `${approach.patternId}|${approach.preferredRuleId}|${approach.nameCase}`;

  const current = mergeBankApproaches(
    BANK_KNOWN_PASSWORD_APPROACHES_SEED,
    loadPersistedBankApproaches(),
  );
  const existing = current[bank] || [];
  if (existing.some((a) => `${a.patternId}|${a.preferredRuleId}|${a.nameCase}` === approachKey)) {
    BANK_KNOWN_PASSWORD_APPROACHES = current;
    return;
  }

  // Newest success first so the next unlock tries it immediately.
  current[bank] = [approach, ...existing];
  BANK_KNOWN_PASSWORD_APPROACHES = current;

  // Never mutate source-controlled JSON during automated test runs.
  if (process.env.VITEST === "true" || process.env.NODE_ENV === "test") {
    return;
  }

  try {
    const { writeFile } = await import("node:fs/promises");
    const { join } = await import("node:path");
    const filePath = join(process.cwd(), "src/lib/gmail/bankKnownPasswordApproaches.json");
    await writeFile(filePath, `${JSON.stringify(current, null, 2)}\n`, "utf8");
  } catch {
    // Read-only deploy / missing cwd — in-memory map still helps this process.
  }
}

function namePrefix(profile: StatementHolderProfile, n: number): string {
  return lettersOnly(profile.firstName).slice(0, n).toUpperCase();
}

function initials(profile: StatementHolderProfile): string {
  const first = lettersOnly(profile.firstName).charAt(0).toUpperCase();
  const last = lettersOnly(profile.lastName).charAt(0).toUpperCase();
  return `${first}${last}`;
}

function candidatesForPattern(
  patternId: string,
  profile: StatementHolderProfile,
): DerivedPdfPasswordCandidate[] {
  const name4 = namePrefix(profile, 4);
  const name5 = namePrefix(profile, 5);
  const init = initials(profile);
  const { day, month, year, yearShort, monthShort } = profile;
  const ddmm = `${day}${month}`;
  const ddmmyyyy = `${day}${month}${year}`;
  const ddmmyy = `${day}${month}${yearShort}`;
  const yyyymmdd = `${year}${month}${day}`;
  const dashed = `${day}-${month}-${year}`;
  const slashed = `${day}/${month}/${year}`;
  const dotted = `${day}.${month}.${year}`;
  const alpha = `${day}${monthShort}${year}`; // 27Feb1995
  const alphaUpper = `${day}${monthShort.toUpperCase()}${year}`; // 27FEB1995
  const alphaLower = `${day}${monthShort.toLowerCase()}${year}`; // 27feb1995

  const withSource = (
    password: string,
    ruleId: StatementPdfPasswordRuleId,
  ): DerivedPdfPasswordCandidate => ({
    password,
    ruleId,
    sourcePatternId: patternId,
  });

  switch (patternId) {
    case "name_plus_dob_ddmm": {
      // IndusInd / Kotak often require lowercase name letters + DDMM (e.g. faru2702).
      const name4Lower = name4.toLowerCase();
      const name4Title = name4 ? `${name4[0]}${name4.slice(1).toLowerCase()}` : "";
      const name5Lower = name5.toLowerCase();
      const firstClean = lettersOnly(profile.firstName);
      const last4 = lettersOnly(profile.lastName).slice(0, 4).toUpperCase();
      return uniqueCandidates([
        withSource(`${name4Lower}${ddmm}`, "name4_dob_ddmm"),
        withSource(`${name4}${ddmm}`, "name4_dob_ddmm"),
        withSource(`${name4Title}${ddmm}`, "name4_dob_ddmm"),
        withSource(`${name5Lower}${ddmm}`, "name5_dob_ddmm"),
        withSource(`${name5}${ddmm}`, "name5_dob_ddmm"),
        withSource(`${name4Lower}${ddmmyy}`, "name4_dob_ddmmyy"),
        withSource(`${name4}${ddmmyy}`, "name4_dob_ddmmyy"),
        withSource(`${name4Lower}${ddmmyyyy}`, "name4_dob_ddmmyyyy"),
        withSource(`${name4}${ddmmyyyy}`, "name4_dob_ddmmyyyy"),
        withSource(`${name4Lower}${year}`, "name4_dob_ddmmyyyy"),
        withSource(`${name4}${year}`, "name4_dob_ddmmyyyy"),
        withSource(`${name4Lower}${alpha}`, "name4_dob_alpha"),
        withSource(`${name4}${alpha}`, "name4_dob_alpha"),
        withSource(`${name4Lower}${alphaUpper}`, "name4_dob_alpha"),
        withSource(`${name4}${alphaUpper}`, "name4_dob_alpha"),
        withSource(`${name4Lower}${alphaLower}`, "name4_dob_alpha"),
        withSource(`${ddmm}${name4Lower}`, "name4_dob_ddmm"),
        withSource(`${ddmm}${name4}`, "name4_dob_ddmm"),
        ...(firstClean.length > 4
          ? [
            withSource(`${firstClean.toLowerCase()}${ddmm}`, "name5_dob_ddmm"),
            withSource(`${firstClean.toUpperCase()}${ddmm}`, "name5_dob_ddmm"),
          ]
          : []),
        ...(last4
          ? [
            withSource(`${last4.toLowerCase()}${ddmm}`, "name4_dob_ddmm"),
            withSource(`${last4}${ddmm}`, "name4_dob_ddmm"),
          ]
          : []),
        withSource(`${init.toLowerCase()}${ddmm}`, "initials_dob_ddmm"),
        withSource(`${init}${ddmm}`, "initials_dob_ddmm"),
      ]);
    }
    case "dob_ddmm":
      return uniqueCandidates([
        withSource(ddmm, "dob_ddmm"),
        withSource(ddmmyyyy, "dob_ddmmyyyy"),
        withSource(ddmmyy, "dob_ddmmyy"),
      ]);
    case "dob_ddmmyyyy":
      return uniqueCandidates([
        withSource(ddmmyyyy, "dob_ddmmyyyy"),
        withSource(dashed, "dob_dashed"),
        withSource(slashed, "dob_slashed"),
        withSource(alpha, "dob_alpha"),
        withSource(alphaUpper, "dob_alpha"),
      ]);
    case "dob_ddmmyy":
      return uniqueCandidates([
        withSource(ddmmyy, "dob_ddmmyy"),
        withSource(ddmm, "dob_ddmm"),
      ]);
    case "dob_generic":
      return uniqueCandidates([
        withSource(ddmmyyyy, "dob_ddmmyyyy"),
        withSource(ddmmyy, "dob_ddmmyy"),
        withSource(ddmm, "dob_ddmm"),
        withSource(yyyymmdd, "dob_yyyymmdd"),
        withSource(dashed, "dob_dashed"),
        withSource(slashed, "dob_slashed"),
        withSource(dotted, "dob_dashed"),
        withSource(alpha, "dob_alpha"),
        withSource(alphaUpper, "dob_alpha"),
        withSource(alphaLower, "dob_alpha"),
        withSource(`${day}${monthShort}${yearShort}`, "dob_alpha"),
        withSource(`${day}${monthShort.toUpperCase()}${yearShort}`, "dob_alpha"),
        withSource(`${day}${monthShort.toLowerCase()}${yearShort}`, "dob_alpha"),
      ]);
    case "pan_plus_dob":
    case "pan_first":
      if (!profile.pan) return [];
      return uniqueCandidates([
        withSource(`${profile.pan.slice(0, 4).toUpperCase()}${ddmm}`, "pan_prefix"),
        withSource(`${profile.pan.slice(0, 5).toUpperCase()}`, "pan_prefix"),
        withSource(`${profile.pan.slice(0, 4).toUpperCase()}${ddmmyyyy}`, "pan_prefix"),
      ]);
    case "dob_ddmmyyyy_card_last4": {
      const last4s = profile.cardLast4s ?? [];
      if (!last4s.length) return [];
      return uniqueCandidates(
        last4s.flatMap((last4) => [
          withSource(`${ddmmyyyy}${last4}`, "dob_ddmmyyyy_card_last4"),
          withSource(`${ddmm}${last4}`, "dob_ddmmyyyy_card_last4"),
          withSource(`${name4}${last4}`, "name4_card_last4"),
          withSource(`${name4.toLowerCase()}${last4}`, "name4_card_last4"),
        ]),
      );
    }
    case "card_last4": {
      const last4s = profile.cardLast4s ?? [];
      if (!last4s.length) return [];
      return uniqueCandidates(
        last4s.flatMap((last4) => [
          withSource(`${ddmmyyyy}${last4}`, "dob_ddmmyyyy_card_last4"),
          withSource(`${name4}${last4}`, "name4_card_last4"),
          withSource(`${name4.toLowerCase()}${last4}`, "name4_card_last4"),
          withSource(last4, "dob_ddmmyyyy_card_last4"),
        ]),
      );
    }
    // Patterns we cannot derive without mobile/account/customer numbers — skip.
    case "mobile_last":
    case "account_last":
    case "customer_id":
      return [];
    default:
      return [];
  }
}

/**
 * Build ordered password candidates for one statement email / locked attachment.
 *
 * Order:
 * 1) request / env overrides
 * 2) remembered per-bank approaches (may be multiple, success order)
 * 3) patterns detected in THIS email body
 * 4) bank defaults
 * 5) every other derivable pattern (all-patterns fallback)
 *
 * Never applies one shared password to every bank — but always eventually
 * tries the full candidate set for that unlock.
 */
export function deriveStatementPdfPasswordCandidates(
  input?: DeriveStatementPdfPasswordInput,
): DerivedPdfPasswordCandidate[] {
  const out: DerivedPdfPasswordCandidate[] = [];

  const request = input?.requestPassword?.trim();
  if (request) out.push({ password: request, ruleId: "request" });

  const envPasswords = splitEnvPasswords(process.env[PRIMARY_ENV], process.env[LIST_ENV]);

  const baseProfile = loadStatementHolderProfile();
  if (!baseProfile) {
    for (const password of envPasswords) {
      out.push({ password, ruleId: "env" });
    }
    return uniqueCandidates(out);
  }

  const corpus = buildEmailCorpus(input);
  const detectedCard = extractCardIdentity(
    input?.cardLast4,
    input?.subject,
    input?.filename,
    input?.snippet,
    input?.bodyText,
  );
  const extraLast4s = [input?.cardLast4, detectedCard.cardLast4]
    .map((v) => (v || "").replace(/\D/g, "").slice(-4))
    .filter((v) => v.length === 4);
  const mergedLast4s = Array.from(new Set([...extraLast4s, ...(baseProfile.cardLast4s ?? [])]));
  const profile: StatementHolderProfile =
    mergedLast4s.length > 0 ? { ...baseProfile, cardLast4s: mergedLast4s } : baseProfile;

  // Remembered bank approaches first (e.g. IndusInd → lowercase name4+DDMM).
  out.push(...candidatesForKnownBankApproaches(input?.bankLabel, profile));

  for (const password of envPasswords) {
    out.push({ password, ruleId: "env" });
  }

  const emailPatternIds = detectPasswordPatternIdsFromEmail(corpus);
  const bankPatternIds = bankDefaultPatternIds(input?.bankLabel);
  const knownPatternIds = lookupKnownBankApproaches(input?.bankLabel).map((a) => a.patternId);
  const allPatternIds = PDF_PASSWORD_HINT_PATTERNS.map((p) => p.id);

  // Known → email → bank defaults → every remaining pattern.
  const orderedPatternIds = [
    ...knownPatternIds,
    ...emailPatternIds,
    ...bankPatternIds,
    ...(input?.emailSpecificOnly ? [] : allPatternIds),
  ];

  const seenPatterns = new Set<string>();
  for (const patternId of orderedPatternIds) {
    if (seenPatterns.has(patternId)) continue;
    seenPatterns.add(patternId);
    out.push(...candidatesForPattern(patternId, profile));
  }

  return uniqueCandidates(out);
}

/**
 * Resolve candidate PDF passwords (string list) for sync/unlock callers.
 */
export function resolveStatementPdfPasswords(
  requestPassword?: string | null,
  context?: Omit<DeriveStatementPdfPasswordInput, "requestPassword">,
): string[] {
  return deriveStatementPdfPasswordCandidates({
    requestPassword,
    ...context,
  }).map((c) => c.password);
}

/** Find which derived candidate matched a successful unlock password. */
export function matchDerivedPasswordRule(
  password: string,
  context?: DeriveStatementPdfPasswordInput,
): DerivedPdfPasswordCandidate | null {
  const needle = password.trim();
  if (!needle) return null;
  return (
    deriveStatementPdfPasswordCandidates(context).find((c) => c.password === needle) || null
  );
}

export function hasConfiguredStatementPdfPassword(): boolean {
  if (resolveStatementPdfPasswords().length > 0) return true;
  return Boolean(loadStatementHolderProfile());
}

export const STATEMENT_PDF_PASSWORD_ENV = {
  PRIMARY: PRIMARY_ENV,
  LIST: LIST_ENV,
  HOLDER_NAME: HOLDER_NAME_ENV,
  HOLDER_DOB: HOLDER_DOB_ENV,
  HOLDER_PAN: HOLDER_PAN_ENV,
} as const;

type BankUnlockSession = {
  successPassword?: string;
  failedPasswords: Set<string>;
};

/** In-memory per-bank unlock cache for this server process (not persisted). */
const BANK_UNLOCK_SESSION = new Map<string, BankUnlockSession>();

export function canonicalStatementBankKey(bankLabel?: string | null): string {
  return (normalizeBankKey(bankLabel) || "unknown").toLowerCase();
}

function sessionForBank(bankLabel?: string | null): BankUnlockSession {
  const key = canonicalStatementBankKey(bankLabel);
  const existing = BANK_UNLOCK_SESSION.get(key);
  if (existing) return existing;
  const created: BankUnlockSession = { failedPasswords: new Set() };
  BANK_UNLOCK_SESSION.set(key, created);
  return created;
}

export function rememberBankUnlockSuccess(bankLabel: string | null | undefined, password: string): void {
  const needle = password.trim();
  if (!needle) return;
  const session = sessionForBank(bankLabel);
  session.successPassword = needle;
  session.failedPasswords.delete(needle);
}

export function rememberBankUnlockFailure(bankLabel: string | null | undefined, password: string): void {
  const needle = password.trim();
  if (!needle) return;
  const session = sessionForBank(bankLabel);
  if (session.successPassword === needle) session.successPassword = undefined;
  session.failedPasswords.add(needle);
}

/**
 * Keep the derived order for the first PDF of a bank.
 * Later PDFs try the cached working password first. Passwords that failed on an
 * earlier PDF stay in the list (tried last) so a blank-password unlock still
 * cycles every bank and generic combination.
 */
export function orderPasswordCandidatesForBank(
  bankLabel: string | null | undefined,
  candidates: DerivedPdfPasswordCandidate[],
): DerivedPdfPasswordCandidate[] {
  const session = sessionForBank(bankLabel);
  const preferred = candidates.filter((candidate) => {
    if (candidate.ruleId === "request") return true;
    return !session.failedPasswords.has(candidate.password);
  });
  const deferred = candidates.filter((candidate) => {
    if (candidate.ruleId === "request") return false;
    return session.failedPasswords.has(candidate.password);
  });
  const remaining = [...preferred, ...deferred];

  const cached = session.successPassword;
  if (!cached) return remaining;

  const hit = remaining.find((candidate) => candidate.password === cached);
  if (!hit) {
    return [{ password: cached, ruleId: "unknown" }, ...remaining];
  }
  return [hit, ...remaining.filter((candidate) => candidate.password !== cached)];
}

export function isRetryablePdfPasswordFailure(err: unknown): boolean {
  return isPdfPasswordError(err) || isPdfPasswordException(err);
}

export type TryPdfPasswordResult<T> =
  | { ok: true; value: T; candidate?: DerivedPdfPasswordCandidate }
  | { ok: false; lastError: unknown };

/**
 * Try candidates one by one. Stop at the first success.
 * Password failures continue; any other error is rethrown.
 */
export async function tryPdfPasswordCandidates<T>(input: {
  bankLabel?: string | null;
  candidates: DerivedPdfPasswordCandidate[];
  tryUnlock: (password: string | undefined, candidate?: DerivedPdfPasswordCandidate) => Promise<T>;
  tryUnencryptedFirst?: boolean;
  onAttempt?: (info: { attempt: number; total: number }) => void;
}): Promise<TryPdfPasswordResult<T>> {
  const ordered = orderPasswordCandidatesForBank(input.bankLabel, input.candidates);
  const attempts: Array<{ password?: string; candidate?: DerivedPdfPasswordCandidate }> = [];
  if (input.tryUnencryptedFirst !== false) {
    attempts.push({ password: undefined });
  }
  for (const candidate of ordered) {
    attempts.push({ password: candidate.password, candidate });
  }

  let lastError: unknown;
  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i]!;
    input.onAttempt?.({ attempt: i + 1, total: attempts.length });
    try {
      const value = await input.tryUnlock(attempt.password, attempt.candidate);
      if (attempt.password) {
        rememberBankUnlockSuccess(input.bankLabel, attempt.password);
      }
      return { ok: true, value, candidate: attempt.candidate };
    } catch (err) {
      if (!isRetryablePdfPasswordFailure(err)) throw err;
      lastError = err;
      if (attempt.password) {
        rememberBankUnlockFailure(input.bankLabel, attempt.password);
      }
    }
  }

  return { ok: false, lastError };
}

/** Test helper — clear per-bank session cache. */
export function __resetBankUnlockSessionForTests(): void {
  BANK_UNLOCK_SESSION.clear();
}
