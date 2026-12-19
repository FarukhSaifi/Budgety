import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { STATEMENT_IMPORT } from "@constants";

import { PdfPasswordError } from "@/lib/statement/pdfPasswordError";

import {
  __resetBankUnlockSessionForTests,
  deriveStatementPdfPasswordCandidates,
  tryPdfPasswordCandidates,
} from "./statementPdfPassword";

function passwordError(code: "required" | "incorrect" = "incorrect") {
  return new PdfPasswordError(
    code === "required"
      ? STATEMENT_IMPORT.PDF_PASSWORD_CODES.REQUIRED
      : STATEMENT_IMPORT.PDF_PASSWORD_CODES.INCORRECT,
    code,
  );
}

describe("deriveStatementPdfPasswordCandidates", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("tries the IndusInd name+DDMM password first, including Indus aliases", () => {
    vi.stubEnv("GMAIL_STATEMENT_HOLDER_NAME", "Farukh");
    vi.stubEnv("GMAIL_STATEMENT_HOLDER_DOB", "1995-02-27");
    vi.stubEnv("GMAIL_STATEMENT_PDF_PASSWORD", "other-bank-pass,faru2702");

    for (const bankLabel of ["IndusInd", "Indus", "Indus Bank"]) {
      const candidates = deriveStatementPdfPasswordCandidates({ bankLabel });
      expect(candidates[0]?.password).toBe("faru2702");
      expect(candidates[0]?.ruleId).toBe("name4_dob_ddmm");
    }
  });

  it("detects Indus filenames as the same bank as IndusInd", async () => {
    const { detectBankLabel } = await import("./lockedAttachmentMeta");
    expect(detectBankLabel({ filename: "Indus_Statement.pdf" })).toBe("IndusInd");
    expect(detectBankLabel({ filename: "IndusInd_Statement.pdf" })).toBe("IndusInd");
  });

  it("splits comma-separated env passwords instead of treating them as one secret", () => {
    vi.stubEnv("GMAIL_STATEMENT_HOLDER_NAME", "Farukh");
    vi.stubEnv("GMAIL_STATEMENT_HOLDER_DOB", "1995-02-27");
    vi.stubEnv("GMAIL_STATEMENT_PDF_PASSWORD", "alpha,beta");

    const passwords = deriveStatementPdfPasswordCandidates({ bankLabel: "HDFC" }).map((c) => c.password);
    expect(passwords).toContain("alpha");
    expect(passwords).toContain("beta");
    expect(passwords).not.toContain("alpha,beta");
  });
});

describe("tryPdfPasswordCandidates", () => {
  beforeEach(() => {
    __resetBankUnlockSessionForTests();
  });

  afterEach(() => {
    __resetBankUnlockSessionForTests();
  });

  const candidates = [
    { password: "first-pass", ruleId: "env" as const },
    { password: "second-pass", ruleId: "dob_ddmmyyyy" as const },
    { password: "third-pass", ruleId: "unknown" as const },
  ];

  it("stops at the first successful password", async () => {
    const tryUnlock = vi.fn(async (password?: string) => {
      if (password === "first-pass") return "unlocked";
      throw passwordError(password ? "incorrect" : "required");
    });

    const result = await tryPdfPasswordCandidates({
      bankLabel: "HDFC",
      candidates,
      tryUnencryptedFirst: false,
      tryUnlock,
    });

    expect(result).toEqual({ ok: true, value: "unlocked", candidate: candidates[0] });
    expect(tryUnlock).toHaveBeenCalledTimes(1);
    expect(tryUnlock).toHaveBeenCalledWith("first-pass", candidates[0]);
  });

  it("succeeds on a later password after earlier failures", async () => {
    const tryUnlock = vi.fn(async (password?: string) => {
      if (password === "second-pass") return "unlocked-later";
      throw passwordError("incorrect");
    });

    const result = await tryPdfPasswordCandidates({
      bankLabel: "ICICI",
      candidates,
      tryUnencryptedFirst: false,
      tryUnlock,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe("unlocked-later");
      expect(result.candidate?.password).toBe("second-pass");
    }
    expect(tryUnlock.mock.calls.map((call) => call[0])).toEqual(["first-pass", "second-pass"]);
  });

  it("returns failure when every password is rejected", async () => {
    const tryUnlock = vi.fn(async () => {
      throw passwordError("incorrect");
    });

    const result = await tryPdfPasswordCandidates({
      bankLabel: "SBI",
      candidates,
      tryUnencryptedFirst: false,
      tryUnlock,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.lastError).toBeInstanceOf(PdfPasswordError);
    }
    expect(tryUnlock).toHaveBeenCalledTimes(3);
  });

  it("tries the cached bank password first on the next PDF, then remaining combinations", async () => {
    const first = vi.fn(async (password?: string) => {
      if (password === "second-pass") return "ok";
      throw passwordError("incorrect");
    });
    await tryPdfPasswordCandidates({
      bankLabel: "Axis",
      candidates,
      tryUnencryptedFirst: false,
      tryUnlock: first,
    });

    const second = vi.fn(async (password?: string) => {
      if (password === "second-pass") return "ok-again";
      throw passwordError("incorrect");
    });
    const result = await tryPdfPasswordCandidates({
      bankLabel: "Axis",
      candidates,
      tryUnencryptedFirst: false,
      tryUnlock: second,
    });

    expect(result.ok).toBe(true);
    expect(second.mock.calls.map((call) => call[0])).toEqual(["second-pass"]);
  });

  it("retries previously failed combinations when a blank unlock runs again", async () => {
    const first = vi.fn(async () => {
      throw passwordError("incorrect");
    });
    await tryPdfPasswordCandidates({
      bankLabel: "IndusInd",
      candidates,
      tryUnencryptedFirst: true,
      tryUnlock: first,
    });

    const second = vi.fn(async (password?: string) => {
      if (password === "third-pass") return "unlocked-retry";
      throw passwordError(password ? "incorrect" : "required");
    });
    const result = await tryPdfPasswordCandidates({
      bankLabel: "IndusInd",
      candidates,
      tryUnencryptedFirst: true,
      tryUnlock: second,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe("unlocked-retry");
    }
    expect(second.mock.calls.map((call) => call[0])).toEqual([
      undefined,
      "first-pass",
      "second-pass",
      "third-pass",
    ]);
  });
});
