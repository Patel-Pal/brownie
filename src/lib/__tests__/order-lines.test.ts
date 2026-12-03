import { describe, expect, it } from "vitest";
import { buildOrderLines, type MenuProductSnapshot } from "@/lib/order-lines";

const products = new Map<string, MenuProductSnapshot>([
  [
    "p1",
    {
      id: "p1",
      name: "Triple Chocolate",
      isAvailable: true,
      categoryName: "Brownie Bowl",
      variations: [
        { name: "500 ML", price: 130, isAvailable: true },
        { name: "Family", price: 300, isAvailable: false },
      ],
    },
  ],
  [
    "p2",
    {
      id: "p2",
      name: "Premium Dessert Bowl",
      isAvailable: false,
      categoryName: "Strawberry Desserts",
      variations: [{ name: "500 ML", price: 200, isAvailable: true }],
    },
  ],
]);

describe("buildOrderLines", () => {
  it("takes unit prices from the menu, not from the request, and totals the lines", () => {
    const { items, subtotal } = buildOrderLines(
      [{ productId: "p1", variationName: "500 ML", quantity: 3, instructions: "less sugar" }],
      products
    );
    expect(items[0]).toMatchObject({
      productName: "Triple Chocolate",
      categoryName: "Brownie Bowl",
      variationName: "500 ML",
      unitPrice: 130,
      quantity: 3,
      lineTotal: 390,
      instructions: "less sugar",
    });
    expect(subtotal).toBe(390);
  });

  it("rejects products that are switched off", () => {
    expect(() =>
      buildOrderLines([{ productId: "p2", variationName: "500 ML", quantity: 1, instructions: "" }], products)
    ).toThrow(/no longer available/);
  });

  it("rejects products that are not on the menu", () => {
    expect(() =>
      buildOrderLines([{ productId: "missing", variationName: "500 ML", quantity: 1, instructions: "" }], products)
    ).toThrow(/no longer available/);
  });

  it("rejects an unknown variation", () => {
    expect(() =>
      buildOrderLines([{ productId: "p1", variationName: "Jumbo", quantity: 1, instructions: "" }], products)
    ).toThrow(/not a valid option/);
  });

  it("rejects an unavailable variation", () => {
    expect(() =>
      buildOrderLines([{ productId: "p1", variationName: "Family", quantity: 1, instructions: "" }], products)
    ).toThrow(/currently unavailable/);
  });
});
