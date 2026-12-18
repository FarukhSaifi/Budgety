/**
 * Local E2E-style checks for Gmail money sync (no live Gmail OAuth required).
 * Run: npx --yes tsx scripts/gmail-money-sync-e2e.mts
 */

import { TRANSACTION_MODES } from "../src/constants/index.ts";
import { parseAlertEmailRegex, inferAlertPaymentMode } from "../src/lib/gmail/emailAlertParser.ts";
import { toCredSpendTransaction } from "../src/lib/gmail/credParser.ts";
import { detectTransactionMode } from "../src/utils/bankStatementParser.ts";
import {
  filterDuplicates,
  hasDuplicate,
  moneyIdentityKey,
  sourceIdentityKey,
} from "../src/utils/duplicateDetection.ts";
import { createImportStreamJob } from "../src/utils/importStreamJob.ts";
import { parsedToStaging, type StagingRow } from "../src/utils/importHelpers.ts";
import { inferPaymentModeFromText } from "../src/utils/paymentModeInference.ts";
import { IMPORT_RECORD_STATUS, IMPORT_SKIP_REASONS } from "../src/constants/importStream.ts";

type Check = { name: string; ok: boolean; detail?: string };
const checks: Check[] = [];

function assert(name: string, ok: boolean, detail?: string) {
  checks.push({ name, ok, detail });
  const mark = ok ? "PASS" : "FAIL";
  console.log(`${mark}  ${name}${detail ? ` — ${detail}` : ""}`);
}

// --- 1. Query/parser money detection + modes ---
const upiAlert = parseAlertEmailRegex(
  "UPI transaction alert",
  "INR 450.00 debited from A/c XX1234 to VPA swiggy@upi on 18-12-2025 via UPI Ref 123456789",
  "2025-12-18T10:00:00+05:30",
);
assert("UPI alert parses", Boolean(upiAlert), upiAlert ? `${upiAlert.title} / ${upiAlert.amount}` : "null");
assert("UPI alert mode=UPI", upiAlert?.paymentMode === TRANSACTION_MODES.UPI, upiAlert?.paymentMode);

const ccAlert = parseAlertEmailRegex(
  "Transaction Alert on your HDFC Bank Credit Card",
  "INR 1,299.00 spent on Credit Card ending XX4321 at AMAZON on 17-12-2025. Avl bal INR 50000",
  "2025-12-17T18:00:00+05:30",
);
assert("CC alert parses", Boolean(ccAlert), ccAlert ? `${ccAlert.title} / ${ccAlert.amount}` : "null");
assert("CC alert mode=Card", ccAlert?.paymentMode === TRANSACTION_MODES.CARD, ccAlert?.paymentMode);

const footerUpiNotOverride = inferAlertPaymentMode(
  "INR 200 spent on Credit Card ending XX11 at ZOMATO. Manage via UPI / NetBanking anytime.",
);
assert("Footer UPI does not override Card", footerUpiNotOverride === TRANSACTION_MODES.CARD, footerUpiNotOverride);

const marketing = parseAlertEmailRegex(
  "Exciting offers from HDFC Bank",
  "Get cashback on your next shopping spree. Visit our website.",
  "2025-12-18",
);
assert("Non-money marketing skipped", marketing === null);

assert(
  "Statement POS narration → Card",
  detectTransactionMode("POS 4321 SWIGGY BANGALORE") === TRANSACTION_MODES.CARD,
);
assert(
  "Statement UPI narration → UPI",
  detectTransactionMode("UPI-SWIGGY-123456789") === TRANSACTION_MODES.UPI,
);

const credSpend = toCredSpendTransaction({
  kind: "spend",
  messageId: "cred-msg-1",
  subject: "You spent INR 999 at Starbucks",
  amount: 999,
  emailDate: "2025-12-16",
  cardIssuer: "HDFC",
  cardLast4: "1234",
} as Parameters<typeof toCredSpendTransaction>[0]);
assert("CRED spend is Card", credSpend?.paymentMode === TRANSACTION_MODES.CARD);
assert("CRED spend has sourceMessageId", credSpend?.sourceMessageId === "cred-msg-1");

assert(
  "inferPaymentMode explicit UPI",
  inferPaymentModeFromText("Paid via UPI to merchant@oksbi") === TRANSACTION_MODES.UPI,
);

// --- 2. Staging preserves mode + source ---
const staged = parsedToStaging([
  {
    ...upiAlert!,
    sourceMessageId: "gmail-msg-upi-1",
  },
  {
    ...ccAlert!,
    sourceMessageId: "gmail-msg-cc-1",
  },
  {
    ...credSpend!,
  },
]);
assert("Staging preserves UPI", staged[0]?.paymentMode === TRANSACTION_MODES.UPI);
assert("Staging preserves Card", staged[1]?.paymentMode === TRANSACTION_MODES.CARD);
assert("Staging preserves CRED Card", staged[2]?.paymentMode === TRANSACTION_MODES.CARD);
assert("Staging keeps sourceMessageId", staged[0]?.sourceMessageId === "gmail-msg-upi-1");

// --- 3. Strict dedupe (money + source) ---
const batch = [
  {
    date: "2025-12-18",
    type: "expense",
    amount: 450,
    title: "swiggy@upi",
    sourceMessageId: "gmail-msg-upi-1",
  },
  {
    date: "2025-12-18",
    type: "expense",
    amount: 450,
    title: "swiggy@upi",
    sourceMessageId: "gmail-msg-upi-1",
  },
  {
    date: "2025-12-18",
    type: "expense",
    amount: 450,
    title: "SWIGGY UPI",
    sourceMessageId: "gmail-msg-upi-1",
  },
];
const { filtered, duplicateCount } = filterDuplicates(batch, []);
assert("In-batch hard dedupe drops twins", filtered.length === 1 && duplicateCount === 2, `kept=${filtered.length}`);

const statementSiblings = filterDuplicates(
  [
    {
      date: "2025-12-18",
      type: "expense",
      amount: 500,
      title: "SWIGGY",
      sourceMessageId: "stmt-msg",
      sourceAttachmentId: "att-1",
    },
    {
      date: "2025-12-18",
      type: "expense",
      amount: 500,
      title: "ZOMATO",
      sourceMessageId: "stmt-msg",
      sourceAttachmentId: "att-1",
    },
  ],
  [],
);
assert(
  "Statement same-day same-amount different merchants kept",
  statementSiblings.filtered.length === 2,
  `kept=${statementSiblings.filtered.length}`,
);

const vsLedger = hasDuplicate(batch[0], [
  { date: "2025-12-18", type: "expense", amount: 450, title: "swiggy@upi" },
]);
assert("Pre-stage vs ledger hard match", vsLedger === true);

assert(
  "sourceIdentityKey stable",
  sourceIdentityKey(batch[0]) === sourceIdentityKey(batch[1]),
);
assert(
  "moneyIdentityKey ignores source",
  moneyIdentityKey(batch[0]) === moneyIdentityKey({ ...batch[0], sourceMessageId: undefined }),
);

// --- 4. Import gate never writes hard duplicates ---
const reviewRows: StagingRow[] = staged.map((row, i) => ({
  ...row,
  selected: true,
  key: `k-${i}`,
}));
const hardKeys = new Set([reviewRows[0].key]);
const job = createImportStreamJob("user-e2e", reviewRows, { hardDuplicateKeys: hardKeys });
assert(
  "Hard dup skipped at import job",
  job.records[reviewRows[0].key]?.status === IMPORT_RECORD_STATUS.SKIPPED &&
    job.records[reviewRows[0].key]?.reason === IMPORT_SKIP_REASONS.DUPLICATE,
);
assert(
  "Non-dup remains pending",
  job.records[reviewRows[1].key]?.status === IMPORT_RECORD_STATUS.PENDING,
);

// Near-match AI flags start unchecked in parsedToStaging
const near = parsedToStaging([
  {
    title: "Amazon",
    amount: 100,
    type: "expense",
    category: "Shopping",
    paymentMode: "Card",
    date: "2025-12-15",
    isRecurring: false,
    imported: true,
    possibleAiDuplicate: true,
    aiDuplicateReason: "Similar to existing Amazon spend",
  },
]);
assert("AI near-dupe starts unchecked", near[0]?.selected === false);
assert("AI near-dupe stays Card", near[0]?.paymentMode === TRANSACTION_MODES.CARD);

const failed = checks.filter((c) => !c.ok);
console.log("\n---");
console.log(`Results: ${checks.length - failed.length}/${checks.length} passed`);
if (failed.length) {
  console.log("Failures:");
  for (const f of failed) console.log(`  - ${f.name}${f.detail ? `: ${f.detail}` : ""}`);
  process.exit(1);
}
console.log("All local E2E checks passed (parser/mode/dedupe/import gate).");
console.log("Live Gmail OAuth sync was not exercised in this harness.");
