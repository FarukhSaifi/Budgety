/**
 * Shared signals for classifying UPI vs Card (and related modes) from alert /
 * statement / CRED text. Used by alert parser + statement mode detection.
 */

/** Explicit UPI transaction cues — win over footer “Manage via UPI”. */
export const PAYMENT_MODE_UPI_EXPLICIT_PATTERN =
  /\bupi[-/]|\bpaid\s+via\s+upi\b|\bupi\s+transaction\b|\bvpa\s+[A-Za-z0-9.\-_@]+|google\s*pay|gpay|phonepe|paytm/i;

/** Generic UPI token (often in email footers). */
export const PAYMENT_MODE_UPI_GENERIC_PATTERN = /\bupi\b/i;

/** Credit / debit card spend environment. */
export const PAYMENT_MODE_CARD_PATTERN =
  /credit\s*card|amex|american\s*express|onecard|uni\s*card|slice\s*card|\bcc\s*xx|\bcard\s*ending|\bcard\s*xx|\bpos\s*purchase|\bpos\b|\bvisa\b|\bmastercard\b|\bruPay\b|\brupay\b/i;

export const PAYMENT_MODE_DEBIT_CARD_PATTERN = /debit\s*card/i;

export const PAYMENT_MODE_NET_BANKING_PATTERN = /net\s*banking|neft|rtgs|imps/i;

export const PAYMENT_MODE_WALLET_PATTERN = /\bwallet\b|paytm\s*wallet|amazon\s*pay/i;

/** Statement narration extras for Card (beyond TRANSACTION_CODE_PATTERNS). */
export const STATEMENT_CARD_NARRATION_PATTERN =
  /\b(?:POS|VISA|MASTERCARD|RUPAY|AMEX|CREDIT\s*CARD|CARD\s*XX|CC\s*XX)\b/i;

/** Money / txn cues that justify AI fallback when regex merchant extract fails. */
export const ALERT_MONEY_CUE_PATTERN =
  /(?:INR|Rs\.?|₹|\bdebited\b|\bcredited\b|\bcharged\b|\bspent\b|\bstatement\b|\bwithdrawn\b|\bpurchase\b)/i;

/** Subject/body cues that an email is a transaction alert (not marketing alone). */
export const ALERT_TXN_CUE_PATTERN =
  /debited|credited|spent|withdrawn|transferred|transaction\s*alert|paid\s*via|charged|purchase\s*of|used\s*for|payment\s+received|approved\s+(?:for|of)/i;

export const ALERT_DEBIT_TYPE_PATTERN =
  /\b(?:is\s+)?debited\b|\bspent\b|\bwithdrawn\b|\bcharged\b|\bpurchase\s+of\b|\bpaid\s+(?:via|to|using|for)\b|\bused\s+(?:for|at)\b|\btransaction\s+of\b|\bapproved\s+(?:for|of)\b/i;

export const ALERT_CREDIT_TYPE_PATTERN =
  /\b(?:is\s+)?credited(?:\s+(?:with|by|to\s+your))?\b|\bdeposited\b|\brefund(?:ed)?\b|\breversed\b|\breceived\s+(?:towards|for|on|INR|Rs\.?|₹)|\bpayment\s+received\b/i;

export const ALERT_AMOUNT_PATTERN = /(?:INR|Rs\.?|₹)\s*([\d,]+(?:\.\d{1,2})?)/i;

export const ALERT_GENERIC_MERCHANT_FILLER =
  /^(?:a\s+transaction|transaction|your\s+.*?(?:card|account|a\/c)|the\s+.*|purchase|payment|spend|card\s+ending|inr|rs\.?|₹|[\d,.\s]+)$/i;

export const ALERT_NON_MERCHANT_PHRASE =
  /^(?:1800|1860)\b|\bfrom\s+anywhere\b|\bcustomer\s*care\b|\bhelpline\b|\btoll\s*free\b/i;

export const ALERT_MERCHANT_LABEL_PATTERN =
  /(?:info|merchant(?:\s*name)?|description|paid\s+to|payee)\s*[:-]\s*([A-Za-z0-9\s\-&.'_/@]{2,60}?)(?=\s*(?:\.|,|\bon\b|\bdated\b|\bref\b|\bavl\b|\bbal\b|\bvia\b|$))/i;

export const ALERT_VPA_PATTERN = /VPA\s+([A-Za-z0-9.\-_@]+)/i;

export const ALERT_MERCHANT_PREP_PATTERN =
  /(?:at|to|towards|for)\s+([A-Za-z0-9\s\-&.'_/@]{2,45}?)(?=\s+(?:on|dated|ref|avl|bal|using|via|through|\d{2}[/-]\d{2}|\.|,|$))/gi;

export const ALERT_SUBJECT_NOISE_PATTERN =
  /transaction\s*alert|update\s+on\s+your|credit\s*card|bank|alert|hdfc|icici|sbi|amex|american\s*express/gi;
