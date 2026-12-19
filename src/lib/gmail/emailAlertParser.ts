/**
 * Parser for instant bank and credit-card transaction alert emails.
 * Handles Indian banks (HDFC, ICICI, SBI, Axis, Kotak, AMEX, UPI).
 */

import {
  ALERT_AMOUNT_PATTERN,
  ALERT_CREDIT_TYPE_PATTERN,
  ALERT_DEBIT_TYPE_PATTERN,
  ALERT_GENERIC_MERCHANT_FILLER,
  ALERT_MERCHANT_LABEL_PATTERN,
  ALERT_MERCHANT_PREP_PATTERN,
  ALERT_MONEY_CUE_PATTERN,
  ALERT_NON_MERCHANT_PHRASE,
  ALERT_SUBJECT_NOISE_PATTERN,
  ALERT_TXN_CUE_PATTERN,
  ALERT_VPA_PATTERN,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from "@constants";

import { extractCardIdentity } from "@utils/cardIdentity";
import { canonicalCategoryName, resolveCategoryName } from "@utils/categoryNormalize";
import { todayStorage, toStorageDate } from "@utils/dateUtils";
import { inferPaymentModeFromText, resolvePaymentMode } from "@utils/paymentModeInference";
import { applyKnownUpiPayeeCategory, categorizeTransaction } from "@utils/transactionCategorization";

import { parseStatementWithAi } from "@/lib/statement/aiParse";
import type { ParsedStatementTransaction } from "@/lib/statement/types";
import type { PaymentMode, TransactionType } from "@/types";

function cleanHtmlToText(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function parseDate(emailDateStr?: string): string {
  // Local calendar day (via toStorageDate) — avoid UTC shift that moves IST evenings
  // into the next month (e.g. 31 Oct evening → 1 Nov UTC).
  if (emailDateStr) {
    const stored = toStorageDate(emailDateStr);
    if (stored) return stored;
  }
  return todayStorage();
}

function normalizeAmount(val: string): number {
  return Math.abs(parseFloat(val.replace(/,/g, "")) || 0);
}

/**
 * Clean merchant or payee name from messy bank alert text.
 */
function cleanMerchantName(raw: string): string {
  let text = raw.trim();
  text = text.replace(/^[.\-,\s:]+|[.\-,\s:]+$/g, "");
  text = text.replace(/^(?:at|to|towards|for|info)\s*:?\s*/i, "");
  text = text.replace(/\s+(?:on|dated|ref|txn|avl|bal).*$/i, "");
  return text.slice(0, 80).trim();
}

function isUsableMerchant(candidate: string): boolean {
  if (!candidate || candidate.length < 2) return false;
  if (ALERT_GENERIC_MERCHANT_FILLER.test(candidate)) return false;
  if (ALERT_NON_MERCHANT_PHRASE.test(candidate)) return false;
  if (/^(?:inr|rs\.?|₹)\s*[\d,]+(?:\.\d{1,2})?$/i.test(candidate)) return false;
  return true;
}

function extractAlertMerchant(subject: string, bodyText: string): string | null {
  const fullText = `${subject} ${bodyText}`;

  const labeledMatch = fullText.match(ALERT_MERCHANT_LABEL_PATTERN) || fullText.match(ALERT_VPA_PATTERN);

  if (labeledMatch?.[1]) {
    const cleaned = cleanMerchantName(labeledMatch[1]);
    if (isUsableMerchant(cleaned)) return cleaned;
  }

  for (const match of fullText.matchAll(ALERT_MERCHANT_PREP_PATTERN)) {
    const cleaned = cleanMerchantName(match[1]);
    if (isUsableMerchant(cleaned)) return cleaned;
  }

  const cleanedSubject = cleanMerchantName(subject.replace(ALERT_SUBJECT_NOISE_PATTERN, ""));
  return isUsableMerchant(cleanedSubject) ? cleanedSubject : null;
}

/**
 * Infer income vs expense from alert wording.
 * Prefer debit when both appear — UPI alerts often say "debited … credited to merchant".
 */
function inferAlertType(fullText: string): TransactionType {
  const hasDebit = ALERT_DEBIT_TYPE_PATTERN.test(fullText);
  const hasCredit = ALERT_CREDIT_TYPE_PATTERN.test(fullText);

  if (hasDebit) return "expense";
  if (hasCredit) return "income";
  return "expense";
}

function resolveAlertCategory(merchant: string, type: TransactionType): string {
  const keyword = categorizeTransaction(merchant, type);
  const other = type === "income" ? INCOME_CATEGORIES.OTHER : EXPENSE_CATEGORIES.OTHER;
  const base =
    keyword && keyword.toLowerCase() !== other.toLowerCase() ? keyword : resolveCategoryName(type, other).category;
  return canonicalCategoryName(type, applyKnownUpiPayeeCategory(merchant, type, base));
}

function withResolvedMode(
  row: ParsedStatementTransaction,
  contextText: string,
): ParsedStatementTransaction {
  const paymentMode = resolvePaymentMode(row.paymentMode ?? row.mode, contextText, row.title, row.description);
  const card = extractCardIdentity(
    contextText,
    row.title,
    row.description,
    row.cardIssuer,
    row.cardLast4,
  );
  return {
    ...row,
    paymentMode,
    mode: paymentMode,
    cardIssuer: row.cardIssuer || card.cardIssuer,
    cardLast4: row.cardLast4 || card.cardLast4,
    cardKind: row.cardKind || card.cardKind,
  };
}

/**
 * Fast regex parser for typical Indian transaction alert emails.
 */
export function parseAlertEmailRegex(
  subject: string,
  bodyText: string,
  emailDate?: string,
): ParsedStatementTransaction | null {
  const fullText = `${subject} ${bodyText}`;

  if (!ALERT_TXN_CUE_PATTERN.test(fullText)) return null;

  const type = inferAlertType(fullText);
  const paymentMode = inferPaymentModeFromText(fullText);

  const amountMatch = fullText.match(ALERT_AMOUNT_PATTERN);
  if (!amountMatch) return null;

  const amount = normalizeAmount(amountMatch[1]);
  if (amount <= 0) return null;

  const merchant = extractAlertMerchant(subject, bodyText);
  if (!merchant) return null;

  const date = parseDate(emailDate);
  const category = resolveAlertCategory(merchant, type);
  const card = extractCardIdentity(subject, bodyText);

  return {
    title: merchant,
    amount,
    type,
    category,
    paymentMode,
    date,
    isRecurring: false,
    imported: true,
    description: merchant,
    mode: paymentMode,
    cardIssuer: card.cardIssuer,
    cardLast4: card.cardLast4,
    cardKind: card.cardKind,
  };
}

/**
 * Master parser: tries fast regex first, then falls back to Gemini AI parser.
 */
export async function parseEmailAlert(
  subject: string,
  bodyHtml: string,
  bodyText: string,
  emailDate?: string,
): Promise<ParsedStatementTransaction[]> {
  const plainText = bodyText.trim() || cleanHtmlToText(bodyHtml);
  if (!plainText) return [];

  const contextText = `${subject} ${plainText}`;

  const regexResult = parseAlertEmailRegex(subject, plainText, emailDate);
  if (regexResult) {
    return [regexResult];
  }

  if (ALERT_MONEY_CUE_PATTERN.test(plainText) || ALERT_MONEY_CUE_PATTERN.test(subject)) {
    try {
      const promptSnippet = `Subject: ${subject}\nDate: ${emailDate || ""}\nBody:\n${plainText.slice(0, 2000)}`;
      const aiResults = await parseStatementWithAi(promptSnippet);
      if (aiResults && aiResults.length > 0) {
        return aiResults.map((row) => withResolvedMode(row, contextText));
      }
    } catch {
      // Ignore AI parsing errors in alert loop
    }
  }

  return [];
}

/** @deprecated Prefer inferPaymentModeFromText — kept for call-site clarity in tests. */
export function inferAlertPaymentMode(fullText: string): PaymentMode {
  return inferPaymentModeFromText(fullText);
}
