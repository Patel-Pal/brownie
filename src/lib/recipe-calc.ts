import {
  isSameFamily,
  roundQuantity,
  toBaseQuantity,
  UNIT_META,
  type UnitCode,
} from "@/lib/units";

export interface RecipeLineInput {
  quantity: number;
  unit: UnitCode;
  ingredientUnit: UnitCode;
  purchasePrice: number;
}

export interface RecipeLineCost {
  baseQuantity: number;
  perPortionBaseQuantity: number;
  lineCost: number;
  perPortionCost: number;
}

export interface RecipeCostSummary {
  lines: RecipeLineCost[];
  costPerBatch: number;
  costPerPortion: number;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calculates ingredient quantities and costs for a recipe.
 * Quantities are expressed in base units (g, ml, pc). Purchase prices are per
 * ingredient stock unit (e.g. per kg).
 */
export function calculateRecipeCosts(
  batchYield: number,
  lines: RecipeLineInput[]
): RecipeCostSummary {
  if (!Number.isFinite(batchYield) || batchYield <= 0) {
    throw new Error("Batch yield must be greater than zero.");
  }

  const computed = lines.map((line) => {
    if (!isSameFamily(line.unit, line.ingredientUnit)) {
      throw new Error("Recipe unit is incompatible with the ingredient's unit.");
    }

    const baseQuantity = toBaseQuantity(line.quantity, line.unit);
    const lineCost = roundMoney(
      (baseQuantity / UNIT_META[line.ingredientUnit].factor) * line.purchasePrice
    );

    return {
      baseQuantity,
      perPortionBaseQuantity: roundQuantity(baseQuantity / batchYield),
      lineCost,
      perPortionCost: roundMoney(lineCost / batchYield),
    };
  });

  const costPerBatch = roundMoney(computed.reduce((sum, l) => sum + l.lineCost, 0));

  return {
    lines: computed,
    costPerBatch,
    costPerPortion: roundMoney(costPerBatch / batchYield),
  };
}
