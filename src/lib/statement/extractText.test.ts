import { deflateSync } from "node:zlib";

import { describe, expect, it, vi } from "vitest";

import { extractPdfPages } from "./extractText";

/** Minimal one-page PDF with visible text, used to assert buffer reuse. */
function buildSimplePdf(text = "Hello"): ArrayBuffer {
  const stream = `BT /F1 12 Tf 10 100 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>stream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let body = "%PDF-1.1\n";
  const offsets = [0];
  objects.forEach((obj, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj${obj}endobj\n`;
  });
  const xrefStart = body.length;
  body += `xref\n0 ${objects.length + 1}\n`;
  body += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i += 1) {
    body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  const bytes = new TextEncoder().encode(body);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

function latin1Pdf(objects: Array<string | Uint8Array>): ArrayBuffer {
  const chunks: Buffer[] = [Buffer.from("%PDF-1.1\n", "latin1")];
  const offsets = [0];
  let cursor = chunks[0]!.length;
  objects.forEach((obj, index) => {
    offsets.push(cursor);
    const header = Buffer.from(`${index + 1} 0 obj`, "latin1");
    const body = typeof obj === "string" ? Buffer.from(obj, "latin1") : Buffer.from(obj);
    const footer = Buffer.from("endobj\n", "latin1");
    chunks.push(header, body, footer);
    cursor += header.length + body.length + footer.length;
  });
  const xrefStart = cursor;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(Buffer.from(xref, "latin1"));
  const bytes = Buffer.concat(chunks);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

function buildFlatePdf(text = "Hello"): ArrayBuffer {
  const stream = deflateSync(Buffer.from(`BT /F1 12 Tf 10 100 Td (${text}) Tj ET`, "latin1"));
  const header = Buffer.from(`<< /Length ${stream.length} /Filter /FlateDecode >>stream\n`, "latin1");
  const footer = Buffer.from("\nendstream", "latin1");
  return latin1Pdf([
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    Buffer.concat([header, stream, footer]),
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ]);
}

function buildInvalidFlatePdf(): ArrayBuffer {
  const broken = Buffer.from("xx", "latin1");
  const header = Buffer.from(`<< /Length ${broken.length} /Filter /FlateDecode >>stream\n`, "latin1");
  const footer = Buffer.from("\nendstream", "latin1");
  return latin1Pdf([
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    Buffer.concat([header, broken, footer]),
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ]);
}

describe("extractPdfPages", () => {
  it("can reopen the same ArrayBuffer after pdf.js transfers it to the worker", async () => {
    const buffer = buildSimplePdf("Reuse");
    const first = await extractPdfPages(buffer);
    expect(buffer.byteLength).toBeGreaterThan(0);
    expect(first.pages.join(" ")).toContain("Reuse");

    const second = await extractPdfPages(buffer);
    expect(second.pageCount).toBe(1);
    expect(second.pages.join(" ")).toContain("Reuse");
  });

  it("extracts text from a FlateDecode content stream", async () => {
    const extracted = await extractPdfPages(buildFlatePdf("FlateText"));
    expect(extracted.pages.join(" ")).toContain("FlateText");
  });

  it("does not log pdf.js Invalid stream warnings for undecodable Flate data", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      await extractPdfPages(buildInvalidFlatePdf());
      const invalidStreamWarnings = warn.mock.calls.filter((args) =>
        args.some((arg) => String(arg).includes("Invalid stream")),
      );
      expect(invalidStreamWarnings).toHaveLength(0);
    } finally {
      warn.mockRestore();
    }
  });
});
