import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_MESSAGES, STATEMENT_IMPORT } from "@constants";

vi.mock("@/lib/userAuth", () => ({
  UserAuthError: class UserAuthError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.name = "UserAuthError";
      this.status = status;
    }
  },
  requireUserFromRequest: vi.fn(),
}));

vi.mock("@/lib/statement/chunkedParse", () => ({
  parsePdfStatementChunked: vi.fn(),
}));

vi.mock("@/lib/statement/aiParse", () => ({
  parseStatementWithAi: vi.fn(),
  classifyAiParseError: vi.fn(),
}));

vi.mock("@/lib/statement/aiNearDuplicate", () => ({
  flagNearDuplicatesWithAi: vi.fn(),
}));

vi.mock("@/lib/statement/extractText", () => ({
  normalizeStatementText: (t: string) => t,
}));

vi.mock("@/lib/gmail/statementPdfPassword", async () => {
  const actual = await vi.importActual<typeof import("@/lib/gmail/statementPdfPassword")>(
    "@/lib/gmail/statementPdfPassword",
  );
  return {
    ...actual,
    deriveStatementPdfPasswordCandidates: vi.fn(),
  };
});

import {
  __resetBankUnlockSessionForTests,
  deriveStatementPdfPasswordCandidates,
} from "@/lib/gmail/statementPdfPassword";
import { flagNearDuplicatesWithAi } from "@/lib/statement/aiNearDuplicate";
import { parseStatementWithAi } from "@/lib/statement/aiParse";
import { parsePdfStatementChunked } from "@/lib/statement/chunkedParse";
import { PdfPasswordError } from "@/lib/statement/pdfPasswordError";
import { requireUserFromRequest, UserAuthError } from "@/lib/userAuth";

import { POST } from "./route";

describe("POST /api/parse-statement", () => {
  beforeEach(() => {
    __resetBankUnlockSessionForTests();
    vi.mocked(requireUserFromRequest).mockResolvedValue({ uid: "u1" } as never);
    vi.mocked(parsePdfStatementChunked).mockReset();
    vi.mocked(flagNearDuplicatesWithAi).mockResolvedValue({
      transactions: [{ title: "Row", amount: 1, type: "expense", date: "2025-01-01" }],
      meta: {},
    } as never);
    vi.mocked(parseStatementWithAi).mockResolvedValue([
      { title: "Row", amount: 1, type: "expense", date: "2025-01-01" },
    ] as never);
  });

  it("returns 401 when unauthenticated", async () => {
    vi.mocked(requireUserFromRequest).mockRejectedValue(new UserAuthError("UNAUTHORIZED", 401));
    const res = await POST(new Request("http://localhost/api/parse-statement", { method: "POST" }));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.code).toBe(STATEMENT_IMPORT.AUTH_UNAUTHORIZED_CODE);
  });

  it("returns 400 when file field missing", async () => {
    const form = new FormData();
    const res = await POST(
      new Request("http://localhost/api/parse-statement", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: form,
      }),
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.PARSE_STATEMENT_FAILED);
  });

  it("returns 415 for unsupported file type", async () => {
    const form = new FormData();
    form.append(STATEMENT_IMPORT.FIELD_NAME, new File(["x"], "notes.docx", { type: "application/msword" }));
    const res = await POST(
      new Request("http://localhost/api/parse-statement", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: form,
      }),
    );
    expect(res.status).toBe(415);
    expect((await res.json()).error).toBe(ERROR_MESSAGES.STATEMENT_UNSUPPORTED_TYPE);
  });

  it("returns 200 for CSV upload", async () => {
    const form = new FormData();
    form.append(
      STATEMENT_IMPORT.FIELD_NAME,
      new File(["date,amount,description\n2025-01-01,-10,Shop"], "stmt.csv", { type: "text/csv" }),
    );
    const res = await POST(
      new Request("http://localhost/api/parse-statement", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: form,
      }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.transactions).toHaveLength(1);
    expect(body.meta.source).toBe("csv");
  });

  it("auto-retries derived password candidates when an uploaded PDF is locked", async () => {
    vi.mocked(deriveStatementPdfPasswordCandidates).mockReturnValue([
      { password: "wrong", ruleId: "dob_ddmmyyyy" },
      { password: "faru2702", ruleId: "name4_dob_ddmm" },
    ]);
    vi.mocked(parsePdfStatementChunked)
      .mockRejectedValueOnce(new PdfPasswordError(STATEMENT_IMPORT.PDF_PASSWORD_CODES.REQUIRED, "required"))
      .mockRejectedValueOnce(new PdfPasswordError(STATEMENT_IMPORT.PDF_PASSWORD_CODES.INCORRECT, "incorrect"))
      .mockResolvedValueOnce({
        transactions: [{ title: "Swiggy", amount: 250, type: "expense", date: "2026-12-01" }],
        meta: { chunksSucceeded: 1, chunksFailed: 0 },
      } as never);

    const form = new FormData();
    form.append(
      STATEMENT_IMPORT.FIELD_NAME,
      new File(["%PDF-1.4"], "IndusInd_Statement.pdf", { type: "application/pdf" }),
    );
    const res = await POST(
      new Request("http://localhost/api/parse-statement", {
        method: "POST",
        headers: { Authorization: "Bearer tok" },
        body: form,
      }),
    );

    expect(res.status).toBe(200);
    expect(parsePdfStatementChunked).toHaveBeenCalledTimes(3);
    expect(parsePdfStatementChunked).toHaveBeenLastCalledWith(expect.any(ArrayBuffer), {
      password: "faru2702",
    });
  });
});