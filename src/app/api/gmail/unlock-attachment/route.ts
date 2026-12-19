import { NextResponse } from "next/server";

import { ERROR_MESSAGES, GMAIL_ERROR_MESSAGES, STATEMENT_IMPORT } from "@constants";

import type { GmailUnlockAttachmentRequest } from "@/types/gmail";

import { collectNovelCategories } from "@utils/categoryNormalize";

import { respondJsonOrSse } from "@/lib/api/sse";
import { GmailAuthError, resolveGmailAccessToken } from "@/lib/gmail/accessToken";
import { downloadGmailAttachment, getGmailMessage } from "@/lib/gmail/gmailClient";
import { buildLockedAttachmentMeta } from "@/lib/gmail/lockedAttachmentMeta";
import {
  deriveStatementPdfPasswordCandidates,
  rememberBankPasswordApproach,
  tryPdfPasswordCandidates,
  type DerivedPdfPasswordCandidate,
} from "@/lib/gmail/statementPdfPassword";
import { classifyAiParseError } from "@/lib/statement/aiParse";
import { parsePdfStatementChunked } from "@/lib/statement/chunkedParse";
import { isPdfPasswordError } from "@/lib/statement/pdfPasswordError";
import type { ParseStatementError, ParseStatementSuccess } from "@/lib/statement/types";
import { requireOwnedUserId, UserAuthError } from "@/lib/userAuth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Must be a literal — Next.js segment config is statically analyzed (see GMAIL_DEFAULTS.MAX_DURATION_SECONDS). */
export const maxDuration = 120;

function jsonError(message: string, status: number, code?: string) {
  const body: ParseStatementError = code ? { error: message, code } : { error: message };
  return NextResponse.json(body, { status });
}

async function handleUnlockAttachment(
  request: Request,
  onProgress?: (info: unknown) => void,
): Promise<NextResponse> {
  try {
    const body = (await request.json().catch(() => ({}))) as Partial<GmailUnlockAttachmentRequest>;
    const { userId } = await requireOwnedUserId(request, body.userId);
    const messageId = body.messageId?.trim();
    const attachmentId = body.attachmentId?.trim();
    const filenameHint = body.filename?.trim() || "";
    // Blank password is valid: derive bank-specific then generic candidates and try them in order.
    const typedPassword = typeof body.pdfPassword === "string" ? body.pdfPassword.trim() : "";

    if (!messageId || !attachmentId) {
      return jsonError(GMAIL_ERROR_MESSAGES.UNLOCK_MISSING_FIELDS, 400);
    }

    let accessToken: string;
    try {
      ({ accessToken } = await resolveGmailAccessToken(userId));
    } catch (authErr) {
      if (authErr instanceof GmailAuthError) {
        return jsonError(
          authErr.message,
          authErr.status,
          authErr.status === 401 ? STATEMENT_IMPORT.AUTH_UNAUTHORIZED_CODE : undefined,
        );
      }
      return jsonError(GMAIL_ERROR_MESSAGES.ACCOUNT_NOT_CONNECTED, 401, STATEMENT_IMPORT.AUTH_UNAUTHORIZED_CODE);
    }

    // Load the statement email so password rules come from THIS message's body —
    // not a single global password for every bank.
    let emailContext: {
      subject?: string;
      snippet?: string;
      bodyText?: string;
      bodyHtml?: string;
      passwordHint?: string;
      bankLabel?: string;
      filename?: string;
      from?: string;
    } = {
      subject: body.subject,
      passwordHint: body.passwordHint,
      bankLabel: body.bankLabel,
      filename: filenameHint || undefined,
      from: body.from,
    };

    try {
      const msg = await getGmailMessage(accessToken, messageId);
      const meta = buildLockedAttachmentMeta(msg, filenameHint || msg.attachments?.[0]?.filename || "");
      emailContext = {
        subject: msg.subject,
        snippet: msg.snippet,
        bodyText: msg.bodyText,
        bodyHtml: msg.bodyHtml,
        passwordHint: body.passwordHint || meta.passwordHint,
        bankLabel: body.bankLabel || meta.bankLabel,
        filename: filenameHint || undefined,
        from: msg.from,
      };
    } catch {
      // Fall back to client-provided hint/bank/subject when the message refetch fails.
    }

    const candidates: DerivedPdfPasswordCandidate[] = deriveStatementPdfPasswordCandidates({
      requestPassword: typedPassword || undefined,
      subject: emailContext.subject,
      snippet: emailContext.snippet,
      bodyText: emailContext.bodyText,
      bodyHtml: emailContext.bodyHtml,
      passwordHint: emailContext.passwordHint,
      bankLabel: emailContext.bankLabel,
      filename: emailContext.filename,
    });

    if (candidates.length === 0) {
      return jsonError(
        ERROR_MESSAGES.PDF_PASSWORD_REQUIRED,
        STATEMENT_IMPORT.PDF_PASSWORD_REQUIRED_HTTP_STATUS,
        STATEMENT_IMPORT.PDF_PASSWORD_CODES.REQUIRED,
      );
    }

    let data: Uint8Array;
    try {
      data = await downloadGmailAttachment(accessToken, messageId, attachmentId);
    } catch {
      return jsonError(GMAIL_ERROR_MESSAGES.ATTACHMENT_DOWNLOAD_FAILED, 502);
    }

    const arrayBuffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
    const filename = filenameHint || emailContext.filename || "statement.pdf";

    let chunked;
    let usedCandidate: DerivedPdfPasswordCandidate | undefined;
    try {
      onProgress?.({ stage: "unlocking" });
      const unlock = await tryPdfPasswordCandidates({
        bankLabel: emailContext.bankLabel,
        candidates,
        tryUnencryptedFirst: !typedPassword,
        onAttempt: (info) => onProgress?.({ stage: "unlocking", ...info }),
        tryUnlock: (password) =>
          parsePdfStatementChunked(arrayBuffer, {
            password: password || typedPassword || undefined,
          }),
      });
      if (!unlock.ok) {
        throw unlock.lastError ?? new Error(ERROR_MESSAGES.PDF_PASSWORD_REQUIRED);
      }
      chunked = unlock.value;
      usedCandidate = unlock.candidate;
    } catch (err) {
      if (isPdfPasswordError(err)) {
        const status =
          err.code === STATEMENT_IMPORT.PDF_PASSWORD_CODES.INCORRECT
            ? STATEMENT_IMPORT.PDF_PASSWORD_INCORRECT_HTTP_STATUS
            : STATEMENT_IMPORT.PDF_PASSWORD_REQUIRED_HTTP_STATUS;
        return jsonError(err.message, status, err.code);
      }
      const aiErr = classifyAiParseError(err);
      if (aiErr) {
        return jsonError(aiErr.message, aiErr.status, aiErr.code);
      }
      // Surface a safe, actionable message — include exception name when present so
      // unlock UI is not a opaque 500 after password retries.
      const detail =
        err instanceof Error && err.name
          ? `${GMAIL_ERROR_MESSAGES.UNLOCK_ATTACHMENT_FAILED} (${err.name})`
          : GMAIL_ERROR_MESSAGES.UNLOCK_ATTACHMENT_FAILED;
      return jsonError(detail, 500);
    }

    if (!chunked) {
      return jsonError(GMAIL_ERROR_MESSAGES.UNLOCK_ATTACHMENT_FAILED, 500);
    }

    if (chunked.transactions.length === 0) {
      if (chunked.meta.parseFailureCode && chunked.meta.parseFailureMessage) {
        const status =
          chunked.meta.parseFailureCode === STATEMENT_IMPORT.AI_ERROR_CODES.RATE_LIMITED ||
          chunked.meta.parseFailureCode === STATEMENT_IMPORT.AI_ERROR_CODES.UNAVAILABLE
            ? STATEMENT_IMPORT.AI_UNAVAILABLE_HTTP_STATUS
            : 502;
        return jsonError(chunked.meta.parseFailureMessage, status, chunked.meta.parseFailureCode);
      }
      if (chunked.meta.chunksFailed > 0 && chunked.meta.chunksSucceeded === 0) {
        return jsonError(ERROR_MESSAGES.STATEMENT_ALL_CHUNKS_FAILED, 502);
      }
      return jsonError(ERROR_MESSAGES.STATEMENT_NO_TRANSACTIONS, 422);
    }

    const { extractCardIdentity } = await import("@utils/cardIdentity");
    const cardContext = `${emailContext.from || ""} ${emailContext.subject || ""} ${filename}`;
    const card = extractCardIdentity(cardContext);
    const transactions = chunked.transactions.map((row) => ({
      ...row,
      sourceMessageId: messageId,
      sourceAttachmentId: attachmentId,
      cardIssuer: row.cardIssuer || card.cardIssuer,
      cardLast4: row.cardLast4 || card.cardLast4,
      cardKind: row.cardKind || card.cardKind,
      ...(usedCandidate
        ? {
            statementPdfPassword: usedCandidate.password,
            statementPdfPasswordRule: usedCandidate.ruleId,
          }
        : {}),
    }));
    const discoveredCategories = collectNovelCategories(transactions);

    if (usedCandidate && emailContext.bankLabel) {
      await rememberBankPasswordApproach({
        bankLabel: emailContext.bankLabel,
        ruleId: usedCandidate.ruleId,
        patternId: usedCandidate.sourcePatternId,
        password: usedCandidate.password,
      });
    }

    const success: ParseStatementSuccess = {
      transactions,
      meta: {
        source: "pdf",
        count: transactions.length,
        discoveredCategories,
        ...chunked.meta,
        ...(usedCandidate
          ? {
              pdfUnlockPassword: usedCandidate.password,
              pdfUnlockRuleId: usedCandidate.ruleId,
              pdfUnlockPatternId: usedCandidate.sourcePatternId,
              pdfUnlockBankLabel: emailContext.bankLabel,
            }
          : {}),
      },
    };
    return NextResponse.json(success);
  } catch (err) {
    if (err instanceof UserAuthError) {
      const unauthorized = err.status === 401;
      return jsonError(
        unauthorized ? ERROR_MESSAGES.AUTH_REQUIRED : err.message,
        err.status,
        unauthorized ? STATEMENT_IMPORT.AUTH_UNAUTHORIZED_CODE : undefined,
      );
    }
    // Avoid leaking upstream/provider details from unexpected failures.
    return jsonError(GMAIL_ERROR_MESSAGES.UNLOCK_ATTACHMENT_FAILED, 500);
  }
}

export async function POST(request: Request) {
  return respondJsonOrSse(
    request,
    (sendProgress) => handleUnlockAttachment(request, sendProgress),
    "unlocking",
  );
}
