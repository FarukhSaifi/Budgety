import { LAST_PAYMENT_MODE_STORAGE_KEY, TRANSACTION_MODES } from "@constants";

import type { PaymentMode } from "@/types";

const FALLBACK: PaymentMode = TRANSACTION_MODES.UPI as PaymentMode;

export function readLastPaymentMode(): PaymentMode {
  if (typeof window === "undefined") return FALLBACK;
  try {
    const raw = window.localStorage.getItem(LAST_PAYMENT_MODE_STORAGE_KEY);
    if (raw && raw.trim()) return raw.trim() as PaymentMode;
  } catch {
    // ignore
  }
  return FALLBACK;
}

export function writeLastPaymentMode(mode: PaymentMode): void {
  if (typeof window === "undefined" || !mode) return;
  try {
    window.localStorage.setItem(LAST_PAYMENT_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}