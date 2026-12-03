import { z } from "zod";
import { INGREDIENT_CATEGORIES } from "@/constants/inventory";
import { UNIT_CODES } from "@/lib/units";

const unitSchema = z.enum(UNIT_CODES);

const optionalDateSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || !Number.isNaN(Date.parse(v)), "Enter a valid expiry date.");

export const ingredientCreateSchema = z.object({
  name: z.string().trim().min(2, "Ingredient name is required.").max(100),
  sku: z
    .string()
    .trim()
    .max(40)
    .regex(/^[A-Za-z0-9_-]*$/, "SKU may only contain letters, numbers, - and _."),
  category: z.enum(INGREDIENT_CATEGORIES),
  unit: unitSchema,
  openingStock: z.number({ message: "Enter opening stock." }).min(0).max(10000000),
  minimumStock: z.number({ message: "Enter minimum stock." }).min(0).max(10000000),
  purchasePrice: z.number({ message: "Enter a purchase price." }).min(0).max(10000000),
  supplierName: z.string().trim().max(120),
  expiryDate: optionalDateSchema,
});

export const ingredientUpdateSchema = ingredientCreateSchema
  .omit({ openingStock: true, unit: true })
  .partial();

export const stockAdjustmentSchema = z.object({
  type: z.enum(["purchase", "adjustment_increase", "adjustment_decrease", "wastage"]),
  quantity: z
    .number({ message: "Enter a quantity." })
    .positive("Quantity must be greater than zero.")
    .max(10000000),
  unitCost: z.number({ message: "Enter a unit cost." }).min(0).max(10000000),
  notes: z.string().trim().max(300),
});

export type IngredientCreateInput = z.infer<typeof ingredientCreateSchema>;
export type IngredientUpdateInput = z.infer<typeof ingredientUpdateSchema>;
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;
