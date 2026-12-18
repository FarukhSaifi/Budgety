import type { GmailLockedAttachment, GmailSyncOptions } from "@/types/gmail";

import type { DuplicateCheckable } from "@utils/duplicateDetection";

import type { ParsedStatementTransaction } from "@/lib/statement/types";

/** Wire body for POST /api/gmail/sync — fields are untrusted until clamped/validated in the route. */
export interface SyncRequestBody extends Omit<GmailSyncOptions, "daysBack" | "maxEmails" | "startDate" | "endDate" | "pdfPassword"> {
  userId?: string;
  daysBack?: number | string;
  maxEmails?: number | string;
  startDate?: string;
  endDate?: string;
  pdfPassword?: string;
  existingTransactions?: DuplicateCheckable[];
}

export interface MessageParseResult {
  parsed: ParsedStatementTransaction[];
  locked: GmailLockedAttachment[];
  errors: string[];
  statementAttachmentsFound: number;
  alertEmailsFound: number;
}
