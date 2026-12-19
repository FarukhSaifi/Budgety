import { NextResponse } from "next/server";

import {
  API_RATE_LIMIT,
  CRED_ERROR_MESSAGES,
  ERROR_MESSAGES,
  GMAIL_DEFAULTS,
  GMAIL_ERROR_MESSAGES,
  GMAIL_UI_TEXT,
} from "@constants";

import type { GmailLockedAttachment, GmailSyncResponse } from "@/types/gmail";

import { extractCardIdentity } from "@utils/cardIdentity";
import { collectNovelCategories } from "@utils/categoryNormalize";
import { hasDuplicate, type DuplicateCheckable } from "@utils/duplicateDetection";
import { runWithConcurrency } from "@utils/runWithConcurrency";

import { respondJsonOrSse } from "@/lib/api/sse";
import { GmailAuthError, resolveGmailAccessToken } from "@/lib/gmail/accessToken";
import { buildGmailBankQuery } from "@/lib/gmail/bankFilters";
import { syncCredEmails } from "@/lib/gmail/credSync";
import { parseEmailAlert } from "@/lib/gmail/emailAlertParser";
import {
  downloadGmailAttachment,
  getGmailMessage,
  searchGmailMessages,
  type GmailAttachment,
  type GmailFetchedMessage,
} from "@/lib/gmail/gmailClient";
import { loadOwnedLedgerForDedupe } from "@/lib/gmail/ledgerForDedupe";
import { buildLockedAttachmentMeta } from "@/lib/gmail/lockedAttachmentMeta";
import {
  deriveStatementPdfPasswordCandidates,
  rememberBankPasswordApproach,
  resolveStatementPdfPasswords,
  tryPdfPasswordCandidates,
} from "@/lib/gmail/statementPdfPassword";
import { updateLastSync } from "@/lib/gmail/storage";
import { checkRateLimit } from "@/lib/rateLimit";
import { flagNearDuplicatesWithAi } from "@/lib/statement/aiNearDuplicate";
import { parseStatementWithAi } from "@/lib/statement/aiParse";
import { parsePdfStatementChunked } from "@/lib/statement/chunkedParse";
import { normalizeStatementText } from "@/lib/statement/extractText";
import { isPdfPasswordError } from "@/lib/statement/pdfPasswordError";
import type { ParsedStatementTransaction } from "@/lib/statement/types";
import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

import type { MessageParseResult, SyncRequestBody } from "./route.types";

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function isIsoDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const t = Date.parse(value);
  return Number.isFinite(t);
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Must be a literal — Next.js segment config is statically analyzed (see GMAIL_DEFAULTS.MAX_DURATION_SECONDS). */
export const maxDuration = 120;

function lockedAttachmentId(messageId: string, attachmentId: string): string {
  return `${messageId}:${attachmentId}`;
}

function withGmailSource(
  rows: ParsedStatementTransaction[],
  messageId: string,
  attachmentId?: string,
  cardContext?: string,
): ParsedStatementTransaction[] {
  const fromContext = cardContext ? extractCardIdentity(cardContext) : null;
  return rows.map((row) => {
    const fromRow = extractCardIdentity(row.title, row.description, row.cardIssuer, row.cardLast4);
    return {
      ...row,
      sourceMessageId: messageId,
      ...(attachmentId ? { sourceAttachmentId: attachmentId } : {}),
      cardIssuer: row.cardIssuer || fromContext?.cardIssuer || fromRow.cardIssuer,
      cardLast4: row.cardLast4 || fromContext?.cardLast4 || fromRow.cardLast4,
      cardKind: row.cardKind || fromContext?.cardKind || fromRow.cardKind,
    };
  });
}

function isStatementAttachment(att: GmailAttachment): { isPdf: boolean; isCsv: boolean } {
  const filename = (att.filename || "").toLowerCase();
  const isPdf = filename.endsWith(".pdf") || att.mimeType.includes("pdf");
  const isCsv =
    filename.endsWith(".csv") ||
    filename.endsWith(".txt") ||
    att.mimeType.includes("csv") ||
    att.mimeType.includes("text");
  return { isPdf, isCsv };
}

async function parseAttachment(
  accessToken: string,
  msg: GmailFetchedMessage,
  att: GmailAttachment,
  requestPdfPassword?: string,
): Promise<{
  parsed: ParsedStatementTransaction[];
  locked?: GmailLockedAttachment;
  error?: string;
}> {
  const { isPdf, isCsv } = isStatementAttachment(att);
  if (!isPdf && !isCsv) return { parsed: [] };

  try {
    const data = await downloadGmailAttachment(accessToken, msg.id, att.attachmentId);

    if (isPdf) {
      const arrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
      const filename = att.filename || GMAIL_DEFAULTS.FALLBACK_PDF_FILENAME;
      const lockedMeta = buildLockedAttachmentMeta(msg, filename);
      // Derive candidates from THIS email's instructions — not one global password for all banks.
      const derived = deriveStatementPdfPasswordCandidates({
        requestPassword: requestPdfPassword,
        subject: msg.subject,
        snippet: msg.snippet,
        bodyText: msg.bodyText,
        bodyHtml: msg.bodyHtml,
        passwordHint: lockedMeta.passwordHint,
        bankLabel: lockedMeta.bankLabel,
        filename,
      });
      const unlock = await tryPdfPasswordCandidates({
        bankLabel: lockedMeta.bankLabel,
        candidates: derived,
        tryUnencryptedFirst: true,
        tryUnlock: (password) =>
          parsePdfStatementChunked(arrayBuffer, {
            password: password || undefined,
            runAiNearDuplicate: false,
          }),
      });
      if (!unlock.ok) {
        throw unlock.lastError;
      }
      const chunked = unlock.value;
      const candidate = unlock.candidate;
      const errors: string[] = [];
      if (chunked.meta.chunkErrors?.length) {
        errors.push(...chunked.meta.chunkErrors);
      }
      if (!chunked.transactions.length && chunked.meta.chunksFailed > 0 && chunked.meta.chunksSucceeded === 0) {
        return {
          parsed: [],
          error:
            chunked.meta.chunkErrors?.[0] ??
            GMAIL_ERROR_MESSAGES.ATTACHMENT_PARSE_FAILED.replace(
              "{filename}",
              att.filename || GMAIL_DEFAULTS.FALLBACK_ATTACHMENT_FILENAME,
            ),
        };
      }
      if (
        candidate?.password &&
        lockedMeta.bankLabel &&
        lockedMeta.bankLabel !== GMAIL_UI_TEXT.IMPORT_GMAIL_BANK_LABEL_FALLBACK
      ) {
        await rememberBankPasswordApproach({
          bankLabel: lockedMeta.bankLabel,
          ruleId: candidate.ruleId,
          patternId: candidate.sourcePatternId,
          password: candidate.password,
        });
      }
      const withPassword = candidate?.password
        ? chunked.transactions.map((row) => ({
            ...row,
            statementPdfPassword: candidate.password,
            statementPdfPasswordRule: candidate.ruleId,
          }))
        : chunked.transactions;
      return {
        parsed: withPassword,
        error: errors.length ? errors.join(" ") : undefined,
      };
    }

    const extractedText = normalizeStatementText(new TextDecoder("utf-8").decode(data));
    if (!extractedText.trim()) return { parsed: [] };

    const parsedTxs = await parseStatementWithAi(extractedText);
    return { parsed: parsedTxs?.length ? parsedTxs : [] };
  } catch (attErr) {
    if (isPdfPasswordError(attErr)) {
      const filename = att.filename || GMAIL_DEFAULTS.FALLBACK_PDF_FILENAME;
      const meta = buildLockedAttachmentMeta(msg, filename);
      return {
        parsed: [],
        locked: {
          id: lockedAttachmentId(msg.id, att.attachmentId),
          messageId: msg.id,
          attachmentId: att.attachmentId,
          filename,
          mimeType: att.mimeType || "application/pdf",
          ...meta,
        },
      };
    }
    return {
      parsed: [],
      error: GMAIL_ERROR_MESSAGES.ATTACHMENT_PARSE_FAILED.replace(
        "{filename}",
        att.filename || GMAIL_DEFAULTS.FALLBACK_ATTACHMENT_FILENAME,
      ),
    };
  }
}

async function processMessage(
  accessToken: string,
  messageId: string,
  options: {
    includeAttachments: boolean;
    includeAlerts: boolean;
    requestPdfPassword?: string;
  },
): Promise<MessageParseResult> {
  const result: MessageParseResult = {
    parsed: [],
    locked: [],
    errors: [],
    statementAttachmentsFound: 0,
    alertEmailsFound: 0,
  };

  try {
    const msg = await getGmailMessage(accessToken, messageId);
    const cardContext = `${msg.from} ${msg.subject} ${msg.bodyText || ""} ${msg.snippet || ""}`;

    if (options.includeAttachments && msg.attachments?.length) {
      const statementAtts = msg.attachments.filter((att) => {
        const { isPdf, isCsv } = isStatementAttachment(att);
        return isPdf || isCsv;
      });
      result.statementAttachmentsFound = statementAtts.length;

      const attResults = await Promise.allSettled(
        statementAtts.map((att) => parseAttachment(accessToken, msg, att, options.requestPdfPassword)),
      );

      for (let i = 0; i < attResults.length; i++) {
        const settled = attResults[i];
        const att = statementAtts[i];
        if (settled.status === "rejected") {
          result.errors.push(
            GMAIL_ERROR_MESSAGES.ATTACHMENT_PARSE_FAILED.replace(
              "{filename}",
              GMAIL_DEFAULTS.FALLBACK_ATTACHMENT_FILENAME,
            ),
          );
          continue;
        }
        const value = settled.value;
        if (value.parsed.length) {
          const attContext = `${cardContext} ${att?.filename || ""}`;
          result.parsed.push(...withGmailSource(value.parsed, msg.id, att?.attachmentId, attContext));
        }
        if (value.locked) result.locked.push(value.locked);
        if (value.error) result.errors.push(value.error);
      }
    }

    if (options.includeAlerts) {
      try {
        const alertTxs = await parseEmailAlert(msg.subject, msg.bodyHtml, msg.bodyText, msg.date);
        if (alertTxs?.length) {
          result.alertEmailsFound = 1;
          result.parsed.push(...withGmailSource(alertTxs, msg.id, undefined, cardContext));
        }
      } catch {
        result.errors.push(GMAIL_ERROR_MESSAGES.ALERT_PARSE_FAILED);
      }
    }
  } catch {
    result.errors.push(GMAIL_ERROR_MESSAGES.MESSAGE_PROCESS_FAILED);
  }

  return result;
}

async function handleGmailSync(request: Request): Promise<NextResponse> {
  try {
    const body = (await request.json().catch(() => ({}))) as SyncRequestBody;
    const { userId } = await requireOwnedUserId(request, body.userId);

    const rate = checkRateLimit(`gmail-sync:${userId}`, API_RATE_LIMIT.GMAIL_SYNC);
    if (!rate.allowed) {
      const retrySec = Math.max(1, Math.ceil(rate.retryAfterMs / 1000));
      return NextResponse.json(
        { error: ERROR_MESSAGES.API_RATE_LIMITED },
        {
          status: 429,
          headers: {
            "Retry-After": String(retrySec),
            "X-RateLimit-Remaining": "0",
          },
        },
      );
    }

    const daysBack = clampInt(
      body.daysBack,
      GMAIL_DEFAULTS.DAYS_BACK,
      GMAIL_DEFAULTS.MIN_DAYS_BACK,
      GMAIL_DEFAULTS.MAX_DAYS_BACK,
    );
    const startDate = isIsoDateString(body.startDate) ? body.startDate : undefined;
    const endDate = isIsoDateString(body.endDate) ? body.endDate : undefined;
    if (startDate && endDate && startDate > endDate) {
      return NextResponse.json({ error: GMAIL_ERROR_MESSAGES.INVALID_DATE_RANGE }, { status: 400 });
    }
    const includeAlerts = body.includeAlerts !== false;
    const includeAttachments = body.includeAttachments !== false;
    const includeCred = body.includeCred !== false;
    const requestPdfPassword =
      typeof body.pdfPassword === "string" ? body.pdfPassword : undefined;
    // Keep a cheap configured check for status-style callers; per-message derivation happens in parseAttachment.
    void resolveStatementPdfPasswords(requestPdfPassword);
    const clientLedger = Array.isArray(body.existingTransactions) ? body.existingTransactions : [];
    const ownedLedger = await loadOwnedLedgerForDedupe(userId);
    const existingTransactions: DuplicateCheckable[] = ownedLedger ?? clientLedger;
    const maxEmails = clampInt(
      body.maxEmails,
      GMAIL_DEFAULTS.MAX_SEARCH_RESULTS,
      GMAIL_DEFAULTS.MIN_SEARCH_RESULTS,
      GMAIL_DEFAULTS.MAX_SEARCH_RESULTS,
    );

    let accessToken: string;
    try {
      ({ accessToken } = await resolveGmailAccessToken(userId));
    } catch (authErr) {
      if (authErr instanceof GmailAuthError) {
        return NextResponse.json({ error: authErr.message }, { status: authErr.status });
      }
      return NextResponse.json({ error: GMAIL_ERROR_MESSAGES.ACCOUNT_NOT_CONNECTED }, { status: 401 });
    }

    // Pass source toggles into the query so disabled alerts don't consume maxResults
    // and crowd out statement PDFs (and vice versa).
    const query = buildGmailBankQuery({
      startDate,
      endDate,
      daysBack,
      includeAlerts,
      includeStatements: includeAttachments,
    });
    const messages = await searchGmailMessages(accessToken, query, maxEmails);

    const messageResults = await runWithConcurrency(messages, GMAIL_DEFAULTS.SYNC_MESSAGE_CONCURRENCY, (item) =>
      processMessage(accessToken, item.id, {
        includeAttachments,
        includeAlerts,
        requestPdfPassword,
      }),
    );

    const allParsed: ParsedStatementTransaction[] = [];
    const errors: string[] = [];
    const lockedAttachments: GmailLockedAttachment[] = [];
    let statementAttachmentsFound = 0;
    let alertEmailsFound = 0;

    for (const result of messageResults) {
      allParsed.push(...result.parsed);
      errors.push(...result.errors);
      lockedAttachments.push(...result.locked);
      statementAttachmentsFound += result.statementAttachmentsFound;
      alertEmailsFound += result.alertEmailsFound;
    }

    // CRED Protect CC bills (separate query — does not compete with bank maxResults).
    let credEmailsScanned = 0;
    let credBills = [] as Awaited<ReturnType<typeof syncCredEmails>>["bills"];
    if (includeCred) {
      try {
        const credResult = await syncCredEmails(accessToken, {
          daysBack,
          startDate,
          endDate,
        });
        credEmailsScanned = credResult.emailsScanned;
        credBills = credResult.bills;
        if (credResult.spendTransactions.length) {
          allParsed.push(...credResult.spendTransactions);
        }
        if (credResult.errors.length) {
          errors.push(...credResult.errors);
        }
      } catch {
        errors.push(CRED_ERROR_MESSAGES.SYNC_FAILED);
      }
    }

    const uniqueBatch: ParsedStatementTransaction[] = [];
    let duplicatesCount = 0;

    // First pass: hard dedupe, including the same payment with a drifted merchant title.
    for (const tx of allParsed) {
      const isDupInDb = hasDuplicate(tx, existingTransactions);
      const isDupInBatch = hasDuplicate(tx, uniqueBatch);
      if (isDupInDb || isDupInBatch) {
        duplicatesCount++;
      } else {
        uniqueBatch.push(tx);
      }
    }

    // Second pass: AI near-duplicates — flag for Review, never drop.
    const { transactions: flaggedBatch, meta: aiNearDuplicate } = await flagNearDuplicatesWithAi(uniqueBatch, {
      existingTransactions,
    });

    const hadUsableOutcome =
      flaggedBatch.length > 0 ||
      lockedAttachments.length > 0 ||
      credBills.length > 0 ||
      duplicatesCount > 0 ||
      errors.length === 0;

    if (hadUsableOutcome) {
      await updateLastSync(userId);
    }

    const discoveredCategories = collectNovelCategories(flaggedBatch);

    const response: GmailSyncResponse = {
      transactions: flaggedBatch,
      credBills,
      meta: {
        emailsScanned: messages.length + credEmailsScanned,
        statementAttachmentsFound,
        alertEmailsFound,
        totalParsed: allParsed.length,
        newCount: flaggedBatch.length,
        duplicatesCount,
        errors,
        lockedAttachments,
        discoveredCategories,
        aiNearDuplicate,
        credEmailsScanned,
        credBillsFound: credBills.length,
      },
    };

    return NextResponse.json(response);
  } catch (err) {
    if (err instanceof UserAuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    // Never forward raw Error.message — upstream providers may embed response bodies.
    const debugName = err instanceof Error ? err.name : typeof err;
    const debugMsg = err instanceof Error ? err.message.slice(0, 160) : "";
    return NextResponse.json(
      {
        error: GMAIL_ERROR_MESSAGES.SYNC_FAILED,
        ...(process.env.NODE_ENV !== "production"
          ? { debug: { name: debugName, message: debugMsg } }
          : {}),
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  return respondJsonOrSse(request, () => handleGmailSync(request), "syncing");
}
