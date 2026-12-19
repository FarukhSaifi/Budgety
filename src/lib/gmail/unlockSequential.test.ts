import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { extractPdfPages } from "@/lib/statement/extractText";
import { isPdfPasswordError } from "@/lib/statement/pdfPasswordError";

import {
  __resetBankUnlockSessionForTests,
  deriveStatementPdfPasswordCandidates,
  tryPdfPasswordCandidates,
} from "./statementPdfPassword";

/** AES-encrypted blank page whose user password is the IndusInd combination faru2702. */
const LOCKED_PDF_BASE64 =
  "JVBERi0xLjMKJeLjz9MKMSAwIG9iago8PAovUHJvZHVjZXIgPGU0Y2EzZjM2YzFkNjY5MzFiMmM1NDU5NmYyOTkxNTQ1NjE1OTk2YjY4OGVlMzlkYzFkNjllY2ViMTE1NGE1MDQ+Cj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9UeXBlIC9QYWdlcwovQ291bnQgMQovS2lkcyBbIDQgMCBSIF0KPj4KZW5kb2JqCjMgMCBvYmoKPDwKL1R5cGUgL0NhdGFsb2cKL1BhZ2VzIDIgMCBSCj4+CmVuZG9iago0IDAgb2JqCjw8Ci9UeXBlIC9QYWdlCi9SZXNvdXJjZXMgPDwKPj4KL01lZGlhQm94IFsgMC4wIDAuMCAyMDAgMjAwIF0KL1BhcmVudCAyIDAgUgo+PgplbmRvYmoKNSAwIG9iago8PAovViA1Ci9SIDYKL0xlbmd0aCAyNTYKL1AgNDI5NDk2NzI5MgovRmlsdGVyIC9TdGFuZGFyZAovTyA8ZmQ1N2Q3NmIwYzIzYmI1YTYxMWMxZDY0ZjgxZDE5M2RhM2M4YmQxMTBkMjQxZDE0ZWNlMjUzZTQ2YmU5Mjg4NGZkODM1MThhYTRmMjUyZGE2YTg3YmU3M2M4YWQ3YjQ4PgovVSA8NTVlYWM1NzYwMTcwZTY2ZjcxMGEzOWIxYTExMjllZjc0ZjRkNmZjY2VkNWMxMjcxNTFhNzk1NWM4MzYyNTUzMWZjZDJkNjUyZGZlODEwN2UyNTEzZTI1Zjk4ZDk0ZmFkPgovQ0YgPDwKL1N0ZENGIDw8Ci9BdXRoRXZlbnQgL0RvY09wZW4KL0NGTSAvQUVTVjMKL0xlbmd0aCAzMgo+Pgo+PgovU3RtRiAvU3RkQ0YKL1N0ckYgL1N0ZENGCi9PRSA8ZDcyNDg3NDM1MTBhMjM0ZmI1M2M2NGZjNzNjMzQ2NjgzY2VlYzdkOTczM2YyMTcyOTQ2YjU4MGY5YjdkMjc3MD4KL1VFIDxjYzU0ZjhlMWNmZmRhNjRhMGEyNGZlNjFlZjQ1MWM1NWM3MzkzZDc5Y2ZiZTY5NjI4ZmEzYjY4NTk1NjM2NTJmPgovUGVybXMgPDIxNDRhYjk3ZjJjN2ZkMTk4NjBmMjcyNjBhNzhhYWU0Pgo+PgplbmRvYmoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDE1IDAwMDAwIG4gCjAwMDAwMDAxMTMgMDAwMDAgbiAKMDAwMDAwMDE3MiAwMDAwMCBuIAowMDAwMDAwMjIxIDAwMDAwIG4gCjAwMDAwMDAzMTUgMDAwMDAgbiAKdHJhaWxlcgo8PAovU2l6ZSA2Ci9Sb290IDMgMCBSCi9JbmZvIDEgMCBSCi9JRCBbIDwzZmU4ZWExMWEwMDQwZDgzZmM2YTkyOWM3N2ZiYzdkZT4gPDNmZThlYTExYTAwNDBkODNmYzZhOTI5Yzc3ZmJjN2RlPiBdCi9FbmNyeXB0IDUgMCBSCj4+CnN0YXJ0eHJlZgo4NzAKJSVFT0YK";

function buildLockedPdf(): ArrayBuffer {
  const bytes = Buffer.from(LOCKED_PDF_BASE64, "base64");
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

describe("encrypted PDF sequential unlock", () => {
  beforeEach(() => {
    __resetBankUnlockSessionForTests();
    vi.stubEnv("GMAIL_STATEMENT_HOLDER_NAME", "Farukh");
    vi.stubEnv("GMAIL_STATEMENT_HOLDER_DOB", "1995-02-27");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    __resetBankUnlockSessionForTests();
  });

  it("fails without a password, then opens with the IndusInd combination on the same buffer", async () => {
    const buffer = buildLockedPdf();
    await expect(extractPdfPages(buffer)).rejects.toSatisfy(isPdfPasswordError);
    expect(buffer.byteLength).toBeGreaterThan(0);

    await expect(extractPdfPages(buffer, "wrong-pass")).rejects.toSatisfy(isPdfPasswordError);
    expect(buffer.byteLength).toBeGreaterThan(0);

    const opened = await extractPdfPages(buffer, "faru2702");
    expect(opened.pageCount).toBe(1);
  });

  it("auto-tries derived IndusInd candidates until faru2702 unlocks", async () => {
    const buffer = buildLockedPdf();
    const candidates = deriveStatementPdfPasswordCandidates({ bankLabel: "IndusInd" });
    expect(candidates[0]?.password).toBe("faru2702");

    const result = await tryPdfPasswordCandidates({
      bankLabel: "IndusInd",
      candidates,
      tryUnencryptedFirst: true,
      tryUnlock: (password) => extractPdfPages(buffer, password),
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.candidate?.password).toBe("faru2702");
      expect(result.value.pageCount).toBe(1);
    }
  });
});
