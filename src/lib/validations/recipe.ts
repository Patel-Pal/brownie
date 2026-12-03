import { z } from "zod";
import { UNIT_CODES } from "@/lib/units";
import { objectIdSchema } from "@/lib/validations/menu";

export const recipeLineSchema = z.object({
  ingredientId: objectIdSchema,
  quantity: z
    .number({ message: "Enter a quantity." })
    .positive("Quantity must be greater than zero.")
    .max(1000000),
  unit: z.enum(UNIT_CODES),
});

export const recipeInputSchema = z.object({
  productId: objectIdSchema,
  name: z.string().trim().min(2, "Recipe name is required.").max(80),
  batchYield: z
    .number({ message: "Enter the batch yield." })
    .int("Batch yield must be a whole number.")
    .min(1, "A batch must yield at least 1 portion.")
    .max(10000),
  notes: z.string().trim().max(500),
  isDefault: z.boolean(),
  lines: z
    .array(recipeLineSchema)
    .min(1, "Add at least one ingredient.")
    .max(40, "Maximum 40 ingredients per recipe."),
});

export const recipeUpdateSchema = recipeInputSchema.omit({ productId: true }).partial();

export type RecipeLineInput = z.infer<typeof recipeLineSchema>;
export type RecipeInput = z.infer<typeof recipeInputSchema>;
export type RecipeUpdateInput = z.infer<typeof recipeUpdateSchema>;
