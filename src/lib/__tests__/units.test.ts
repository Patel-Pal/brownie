import { describe, expect, it } from "vitest";
import {
  convertQuantity,
  formatBaseQuantity,
  formatStock,
  isSameFamily,
  toBaseQuantity,
  unitFamily,
} from "@/lib/units";

describe("unit conversion", () => {
  it("converts stock and recipe units into base units", () => {
    expect(toBaseQuantity(1.2, "kg")).toBe(1200);
    expect(toBaseQuantity(100, "gram")).toBe(100);
    expect(toBaseQuantity(0.5, "litre")).toBe(500);
    expect(toBaseQuantity(3, "piece")).toBe(3);
  });

  it("converts between units of the same family", () => {
    expect(convertQuantity(1, "kg", "gram")).toBe(1000);
    expect(convertQuantity(2500, "ml", "litre")).toBe(2.5);
  });

  it("refuses to convert across families", () => {
    expect(() => convertQuantity(1, "kg", "litre")).toThrow(/Cannot convert/);
  });

  it("identifies families and compatibility", () => {
    expect(unitFamily("kg")).toBe("mass");
    expect(unitFamily("ml")).toBe("volume");
    expect(unitFamily("piece")).toBe("count");
    expect(isSameFamily("kg", "gram")).toBe(true);
    expect(isSameFamily("kg", "litre")).toBe(false);
  });

  it("formats quantities for humans", () => {
    expect(formatStock(1.2, "kg")).toBe("1.2 kg");
    expect(formatStock(12, "piece")).toBe("12 pc");
    expect(formatBaseQuantity(1500, "mass")).toBe("1.5 kg");
    expect(formatBaseQuantity(100, "mass")).toBe("100 g");
    expect(formatBaseQuantity(250, "volume")).toBe("250 ml");
    expect(formatBaseQuantity(2000, "volume")).toBe("2 L");
  });
});
