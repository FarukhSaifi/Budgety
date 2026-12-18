/**
 * Shared payment-mode classification for Gmail alerts, statement narrations, and CRED.
 * Priority: explicit UPI → Card → generic UPI → Net Banking → Wallet → Other.
 */

import {
  PAYMENT_MODE_CARD_PATTERN,
  PAYMENT_MODE_DEBIT_CARD_PATTERN,
  PAYMENT_MODE_NET_BANKING_PATTERN,
  PAYMENT_MODE_UPI_EXPLICIT_PATTERN,
  PAYMENT_MODE_UPI_GENERIC_PATTERN,
  PAYMENT_MODE_WALLET_PATTERN,
  STATEMENT_CARD_NARRATION_PATTERN,
  TRANSACTION_MODES,
} from "@constants";

import { detectTransactionMode } from "@utils/bankStatementParser";

import type { PaymentMode } from "@/types";

/**
 * Infer payment mode from free-form alert / email body text.
 */
export function inferPaymentModeFromText(fullText: string): PaymentMode {
  if (!fullText?.trim()) return TRANSACTION_MODES.OTHER as PaymentMode;

  if (PAYMENT_MODE_UPI_EXPLICIT_PATTERN.test(fullText)) {
    return TRANSACTION_MODES.UPI as PaymentMode;
  }
  if (PAYMENT_MODE_CARD_PATTERN.test(fullText) || PAYMENT_MODE_DEBIT_CARD_PATTERN.test(fullText)) {
    return TRANSACTION_MODES.CARD as PaymentMode;
  }
  if (PAYMENT_MODE_UPI_GENERIC_PATTERN.test(fullText)) {
    return TRANSACTION_MODES.UPI as PaymentMode;
  }
  if (PAYMENT_MODE_NET_BANKING_PATTERN.test(fullText)) {
    return TRANSACTION_MODES.NET_BANKING as PaymentMode;
  }
  if (PAYMENT_MODE_WALLET_PATTERN.test(fullText)) {
    return TRANSACTION_MODES.WALLET as PaymentMode;
  }
  return TRANSACTION_MODES.OTHER as PaymentMode;
}

/**
 * Resolve payment mode for a staged/parsed row: keep strong modes, else infer from text.
 */
export function resolvePaymentMode(
  existing: PaymentMode | string | undefined | null,
  ...textParts: Array<string | undefined | null>
): PaymentMode {
  const current = (existing || "").trim();
  if (
    current &&
    current !== TRANSACTION_MODES.OTHER &&
    Object.values(TRANSACTION_MODES).includes(current as (typeof TRANSACTION_MODES)[keyof typeof TRANSACTION_MODES])
  ) {
    return current as PaymentMode;
  }

  const blob = textParts.filter(Boolean).join(" ");
  const fromAlert = inferPaymentModeFromText(blob);
  if (fromAlert !== TRANSACTION_MODES.OTHER) return fromAlert;

  if (STATEMENT_CARD_NARRATION_PATTERN.test(blob)) {
    return TRANSACTION_MODES.CARD as PaymentMode;
  }

  const fromNarration = detectTransactionMode(blob);
  if (fromNarration && fromNarration !== TRANSACTION_MODES.OTHER) {
    return fromNarration as PaymentMode;
  }

  return TRANSACTION_MODES.OTHER as PaymentMode;
}
