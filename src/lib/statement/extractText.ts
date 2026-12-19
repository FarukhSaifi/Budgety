import { STATEMENT_IMPORT } from "@constants";

import { isPdfPasswordException, mapPdfPasswordException, PdfPasswordError } from "@/lib/statement/pdfPasswordError";
import type { ExtractedPdfPages } from "@/lib/statement/types";

export { isPdfPasswordError, mapPdfPasswordException, PdfPasswordError } from "@/lib/statement/pdfPasswordError";
export type { ExtractedPdfPages, PdfPasswordErrorCode } from "@/lib/statement/types";

async function destroyPdfResource(resource: { destroy?: () => Promise<void> | void } | null | undefined) {
  try {
    await resource?.destroy?.();
  } catch {
    // Best-effort cleanup of pdf.js WASM/font buffers.
  }
}

/**
 * pdf.js transfers `data.buffer` to its worker, which detaches the caller's ArrayBuffer.
 * Sequential unlock retries the same PDF with the next password, so each open needs its own copy.
 */
function clonePdfBytes(buffer: ArrayBuffer): Uint8Array {
  // `new Uint8Array(buffer)` is a view of the same ArrayBuffer. pdf.js detaches
  // that buffer on open, so sequential password retries need an independent copy.
  return new Uint8Array(buffer.slice(0));
}

/**
 * Extract per-page plain text from a PDF buffer using pdfjs-dist (Node runtime, no worker).
 * Supports optional password for protected bank/credit-card statements.
 */
export async function extractPdfPages(buffer: ArrayBuffer, password?: string): Promise<ExtractedPdfPages> {
  // Pre-load worker onto globalThis so pdf.js skips dynamic `./pdf.worker.mjs`
  // resolution and Next.js / Vercel Output File Tracing bundles the worker file.
  const globalForPdf = globalThis as { pdfjsWorker?: unknown };
  if (!globalForPdf.pdfjsWorker) {
    // @ts-expect-error pdfjs-dist worker bundle ships without TypeScript declarations
    globalForPdf.pdfjsWorker = await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
  }
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // pdf.js types vary across builds; destroy() is present at runtime.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let loadingTask: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let pdf: any = null;

  try {
    loadingTask = pdfjs.getDocument({
      data: clonePdfBytes(buffer),
      useSystemFonts: true,
      disableFontFace: true,
      // Password retries decrypt streams to empty/garbage bytes. pdf.js recovers
      // those as NullStream and otherwise floods the server log with warnings.
      verbosity: pdfjs.VerbosityLevel.ERRORS,
      ...(password ? { password } : {}),
    });

    pdf = await loadingTask.promise;
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const line = content.items.map((item: { str?: string }) => ("str" in item ? String(item.str) : "")).join(" ");
      pages.push(line);
    }

    return { pages, pageCount: pages.length };
  } catch (err) {
    if (isPdfPasswordException(err)) {
      throw new PdfPasswordError(mapPdfPasswordException(err, password, pdfjs.PasswordResponses));
    }
    // When a password was supplied, pdf.js often throws non-PasswordException
    // failures for an incorrect password (worker/response errors). Treat those
    // as incorrect-password so unlock can try the next derived candidate.
    if (password?.trim()) {
      throw new PdfPasswordError(
        STATEMENT_IMPORT.PDF_PASSWORD_CODES.INCORRECT,
        err instanceof Error && err.message ? err.message : undefined,
      );
    }
    throw err;
  } finally {
    await destroyPdfResource(pdf);
    await destroyPdfResource(loadingTask);
  }
}

/**
 * Extract plain text from a PDF buffer (all pages joined).
 * Prefer {@link extractPdfPages} + chunked parsing for large statements.
 */
export async function extractPdfText(buffer: ArrayBuffer, password?: string): Promise<string> {
  const { pages } = await extractPdfPages(buffer, password);
  return pages.join("\n").trim();
}

/** Normalize line endings and trim empty lines for CSV / statement text. */
export function normalizeStatementText(raw: string): string {
  return raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
}

/** Truncate oversized statement text before sending to the AI model (per chunk). */
export function truncateForAi(text: string): string {
  const max = STATEMENT_IMPORT.MAX_TEXT_CHARS;
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\n\n[Truncated: statement exceeded ${max} characters]`;
}
