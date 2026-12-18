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

import { flagNearDuplicatesWithAi } from "@/lib/statement/aiNearDuplicate";
import { parseStatementWithAi } from "@/lib/statement/aiParse";
import { requireUserFromRequest, UserAuthError } from "@/lib/userAuth";

import { POST } from "./route";

describe("POST /api/parse-statement", () => {
  beforeEach(() => {
    vi.mocked(requireUserFromRequest).mockResolvedValue({ uid: "u1" } as never);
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
});