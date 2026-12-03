import type { DiscountType } from "@/constants/orders";

export interface BillInput {
  subtotal: number;
  discountType: DiscountType;
  /** Fixed amount in currency units, or a percentage between 0 and 100. */
  discountValue: number;
  /** GST / tax percentage applied after discount (taxes are exclusive of menu prices). */
  taxPercentage: number;
}

export interface BillResult {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxPercentage: number;
  taxAmount: number;
  totalAmount: number;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Pure billing calculation shared by the waiter checkout preview and the server.
 * The server always recalculates; client results are never trusted.
 */
export function calculateBill(input: BillInput): BillResult {
  const subtotal = roundMoney(Math.max(input.subtotal, 0));

  let discountAmount = 0;
  if (input.discountType === "fixed") {
    discountAmount = Math.min(roundMoney(Math.max(input.discountValue, 0)), subtotal);
  } else if (input.discountType === "percentage") {
    const pct = Math.min(Math.max(input.discountValue, 0), 100);
    discountAmount = Math.min(roundMoney((subtotal * pct) / 100), subtotal);
  }

  const taxableAmount = roundMoney(subtotal - discountAmount);
  const taxPercentage = Math.max(input.taxPercentage, 0);
  const taxAmount = roundMoney((taxableAmount * taxPercentage) / 100);
  const totalAmount = roundMoney(taxableAmount + taxAmount);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxPercentage,
    taxAmount,
    totalAmount,
  };
}

/** The GST rate that applies right now: 0 when the admin has switched GST off. */
export function effectiveTaxPercentage(settings: { gstEnabled?: boolean; taxPercentage: number }): number {
  return settings.gstEnabled === false ? 0 : settings.taxPercentage;
}
