import { describe, expect, it } from "vitest";
import { computeStockStatus, isExpiringSoon } from "@/lib/inventory-status";

const DAY = 24 * 60 * 60 * 1000;

describe("computeStockStatus", () => {
  it("is out of stock at zero or below", () => {
    expect(computeStockStatus(0, 5)).toBe("out_of_stock");
    expect(computeStockStatus(-1, 5)).toBe("out_of_stock");
  });

  it("is low at or under the minimum level", () => {
    expect(computeStockStatus(5, 5)).toBe("low_stock");
    expect(computeStockStatus(0.5, 5)).toBe("low_stock");
  });

  it("is in stock above the minimum level", () => {
    expect(computeStockStatus(5.01, 5)).toBe("in_stock");
  });
});

describe("isExpiringSoon", () => {
  const now = new Date("2026-12-03T00:00:00Z");

  it("flags items expiring within the 7-day window", () => {
    expect(isExpiringSoon(new Date(now.getTime() + 3 * DAY), now)).toBe(true);
    expect(isExpiringSoon(new Date(now.getTime() + 7 * DAY), now)).toBe(true);
  });

  it("does not flag items beyond the window", () => {
    expect(isExpiringSoon(new Date(now.getTime() + 10 * DAY), now)).toBe(false);
  });

  it("flags already expired items", () => {
    expect(isExpiringSoon(new Date(now.getTime() - DAY), now)).toBe(true);
  });

  it("ignores items with no expiry date", () => {
    expect(isExpiringSoon(null, now)).toBe(false);
    expect(isExpiringSoon(undefined, now)).toBe(false);
  });
});
