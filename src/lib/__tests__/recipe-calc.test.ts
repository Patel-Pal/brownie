import { describe, expect, it } from "vitest";
import { calculateRecipeCosts } from "@/lib/recipe-calc";

/**
 * Classic brownie batch from the spec: 12 portions where each portion holds
 * 100 g chocolate, 50 g butter, 80 g flour, 60 g sugar and 20 g cocoa.
 */
const CLASSIC_BATCH = [
  { quantity: 1.2, unit: "kg" as const, ingredientUnit: "kg" as const, purchasePrice: 900 }, // dark chocolate
  { quantity: 0.6, unit: "kg" as const, ingredientUnit: "kg" as const, purchasePrice: 550 }, // butter
  { quantity: 0.96, unit: "kg" as const, ingredientUnit: "kg" as const, purchasePrice: 60 }, // flour
  { quantity: 0.72, unit: "kg" as const, ingredientUnit: "kg" as const, purchasePrice: 55 }, // sugar
  { quantity: 0.24, unit: "kg" as const, ingredientUnit: "kg" as const, purchasePrice: 650 }, // cocoa
];

describe("calculateRecipeCosts", () => {
  it("produces the spec's per-portion quantities for the classic batch", () => {
    const result = calculateRecipeCosts(12, CLASSIC_BATCH);
    const perPortionGrams = result.lines.map((l) => l.perPortionBaseQuantity);

    expect(perPortionGrams).toEqual([100, 50, 80, 60, 20]);
  });

  it("computes line, batch and per-portion costs", () => {
    const result = calculateRecipeCosts(12, CLASSIC_BATCH);

    expect(result.lines.map((l) => l.lineCost)).toEqual([1080, 330, 57.6, 39.6, 156]);
    // 1080 + 330 + 57.6 + 39.6 + 156 = 1663.2 per batch; ÷ 12 portions = 138.6 each
    expect(result.costPerBatch).toBe(1663.2);
    expect(result.costPerPortion).toBe(138.6);
  });

  it("converts recipe units (grams) against a kg purchase price", () => {
    const result = calculateRecipeCosts(10, [
      { quantity: 250, unit: "gram", ingredientUnit: "kg", purchasePrice: 900 },
    ]);

    expect(result.lines[0].baseQuantity).toBe(250);
    expect(result.lines[0].lineCost).toBe(225);
    expect(result.costPerPortion).toBe(22.5);
  });

  it("rejects a zero or invalid batch yield", () => {
    expect(() => calculateRecipeCosts(0, CLASSIC_BATCH)).toThrow(/Batch yield/);
    expect(() => calculateRecipeCosts(Number.NaN, CLASSIC_BATCH)).toThrow(/Batch yield/);
  });

  it("rejects units from a different family than the stock unit", () => {
    expect(() =>
      calculateRecipeCosts(12, [
        { quantity: 100, unit: "ml", ingredientUnit: "kg", purchasePrice: 900 },
      ])
    ).toThrow(/incompatible/);
  });
});
