import { describe, expect, it } from "vitest";
import { calculateBill, effectiveTaxPercentage } from "@/lib/billing";

describe("calculateBill", () => {
  it("applies tax on the subtotal when there is no discount", () => {
    const bill = calculateBill({ subtotal: 1000, discountType: "none", discountValue: 0, taxPercentage: 5 });
    expect(bill).toMatchObject({ subtotal: 1000, discountAmount: 0, taxableAmount: 1000, taxAmount: 50, totalAmount: 1050 });
  });

  it("applies a fixed discount before tax", () => {
    const bill = calculateBill({ subtotal: 1000, discountType: "fixed", discountValue: 100, taxPercentage: 5 });
    expect(bill.discountAmount).toBe(100);
    expect(bill.taxAmount).toBe(45);
    expect(bill.totalAmount).toBe(945);
  });

  it("caps a fixed discount at the subtotal", () => {
    const bill = calculateBill({ subtotal: 250, discountType: "fixed", discountValue: 900, taxPercentage: 5 });
    expect(bill.discountAmount).toBe(250);
    expect(bill.totalAmount).toBe(0);
  });

  it("applies percentage discounts and rounds to paise", () => {
    const bill = calculateBill({ subtotal: 333.33, discountType: "percentage", discountValue: 10, taxPercentage: 5 });
    expect(bill.discountAmount).toBe(33.33);
    expect(bill.taxableAmount).toBe(300);
    expect(bill.taxAmount).toBe(15);
    expect(bill.totalAmount).toBe(315);
  });

  it("clamps percentages above 100", () => {
    const bill = calculateBill({ subtotal: 400, discountType: "percentage", discountValue: 150, taxPercentage: 0 });
    expect(bill.discountAmount).toBe(400);
    expect(bill.totalAmount).toBe(0);
  });

  it("rounds tax to two decimals", () => {
    const bill = calculateBill({ subtotal: 99, discountType: "none", discountValue: 0, taxPercentage: 5 });
    expect(bill.taxAmount).toBe(4.95);
    expect(bill.totalAmount).toBe(103.95);
  });
});

describe("effectiveTaxPercentage", () => {
  it("returns the configured rate while GST is on (or the flag is missing on old settings)", () => {
    expect(effectiveTaxPercentage({ gstEnabled: true, taxPercentage: 5 })).toBe(5);
    expect(effectiveTaxPercentage({ taxPercentage: 12 })).toBe(12);
  });

  it("returns 0 when GST is switched off, so bills carry no tax", () => {
    const rate = effectiveTaxPercentage({ gstEnabled: false, taxPercentage: 5 });
    expect(rate).toBe(0);
    const bill = calculateBill({ subtotal: 1000, discountType: "none", discountValue: 0, taxPercentage: rate });
    expect(bill).toMatchObject({ taxAmount: 0, totalAmount: 1000 });
  });
});
