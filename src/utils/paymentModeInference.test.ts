import { describe, expect, it } from "vitest";

import { TRANSACTION_MODES } from "@constants";

import { inferPaymentModeFromText, resolvePaymentMode } from "./paymentModeInference";

describe("inferPaymentModeFromText", () => {
  it("classifies explicit UPI before card wording", () => {
    expect(
      inferPaymentModeFromText("INR 500 debited via UPI to merchant VPA user@upi"),
    ).toBe(TRANSACTION_MODES.UPI);
  });

  it("classifies card alerts as Card", () => {
    expect(
      inferPaymentModeFromText("Rs.1,200 spent on your Credit Card ending 4242 at AMAZON"),
    ).toBe(TRANSACTION_MODES.CARD);
  });

  it("classifies generic UPI cues when explicit pattern is absent", () => {
    expect(inferPaymentModeFromText("Payment successful via upi to coffee@okhdfcbank")).toBe(
      TRANSACTION_MODES.UPI,
    );
  });

  it("returns Other for empty or unrelated text", () => {
    expect(inferPaymentModeFromText("")).toBe(TRANSACTION_MODES.OTHER);
    expect(inferPaymentModeFromText("Your OTP is 123456")).toBe(TRANSACTION_MODES.OTHER);
  });
});

describe("resolvePaymentMode", () => {
  it("keeps a strong existing mode", () => {
    expect(resolvePaymentMode(TRANSACTION_MODES.CARD, "paid via UPI")).toBe(TRANSACTION_MODES.CARD);
  });

  it("infers from text when existing mode is Other", () => {
    expect(resolvePaymentMode(TRANSACTION_MODES.OTHER, "UPI txn to zomato")).toBe(TRANSACTION_MODES.UPI);
  });
});
