import { describe, expect, it } from "vitest";

import { TRANSACTION_MODES } from "@constants";

import { inferAlertPaymentMode, parseAlertEmailRegex } from "./emailAlertParser";

describe("parseAlertEmailRegex", () => {
  it("parses a typical UPI debit alert", () => {
    const subject = "UPI transaction alert";
    const body =
      "Dear Customer, Rs.350.00 has been debited from your a/c via UPI to SWIGGY on 18-12-2026. Ref: 12345.";

    const parsed = parseAlertEmailRegex(subject, body, "2026-12-18T10:00:00+05:30");

    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(350);
    expect(parsed?.type).toBe("expense");
    expect(parsed?.paymentMode).toBe(TRANSACTION_MODES.UPI);
    expect(parsed?.title.toLowerCase()).toContain("swiggy");
    expect(parsed?.date).toBe("2026-12-18");
  });

  it("parses a credit-card spend alert as Card", () => {
    const subject = "Credit Card Transaction";
    const body =
      "INR 1,499.00 spent on your Credit Card XX1234 at FLIPKART on 18-Dec-2026. Avl limit updated.";

    const parsed = parseAlertEmailRegex(subject, body, "2026-12-18");

    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(1499);
    expect(parsed?.type).toBe("expense");
    expect(parsed?.paymentMode).toBe(TRANSACTION_MODES.CARD);
  });

  it("returns null when amount or merchant cannot be extracted", () => {
    expect(parseAlertEmailRegex("Hello", "No money cues here")).toBeNull();
  });
});

describe("inferAlertPaymentMode", () => {
  it("delegates UPI classification", () => {
    expect(inferAlertPaymentMode("debited via UPI Ref ABC")).toBe(TRANSACTION_MODES.UPI);
  });
});
