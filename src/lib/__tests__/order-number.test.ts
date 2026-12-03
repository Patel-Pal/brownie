import { describe, expect, it } from "vitest";
import { formatOrderNumber, formatReceiptNumber, getIstDayKey } from "@/lib/order-number";
import { normalizePhone } from "@/lib/phone";

describe("order numbers", () => {
  it("uses the India calendar day even just after UTC midnight", () => {
    // 2026-12-03 19:30 UTC is 2026-12-04 01:00 in IST.
    expect(getIstDayKey(new Date("2026-12-03T19:30:00Z"))).toBe("261204");
  });

  it("formats order and receipt numbers with zero-padded sequences", () => {
    const date = new Date("2026-12-03T06:00:00Z");
    expect(formatOrderNumber(date, 7)).toBe("BB-261203-007");
    expect(formatReceiptNumber(date, 42)).toBe("RC-261203-0042");
  });
});

describe("normalizePhone", () => {
  it("accepts Indian mobile numbers with spaces or dashes", () => {
    expect(normalizePhone("98230 44812")).toBe("9823044812");
    expect(normalizePhone("+91-98230-44812")).toBe("+919823044812");
  });

  it("rejects short or non-numeric values", () => {
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("98230abcde")).toBeNull();
  });
});
