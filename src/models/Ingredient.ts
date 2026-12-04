import mongoose, { Schema, type Document, type Model } from "mongoose";
import { INGREDIENT_CATEGORIES, type IngredientCategory } from "@/constants/inventory";
import { UNIT_CODES, type UnitCode } from "@/lib/units";

export interface IIngredient extends Document {
  name: string;
  sku: string;
  category: IngredientCategory;
  unit: UnitCode;
  currentStock: number;
  /** Stock held for confirmed orders (managed by the Phase 6 reservation flow). */
  reservedStock: number;
  minimumStock: number;
  purchasePrice: number;
  supplierName: string;
  expiryDate: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const IngredientSchema = new Schema<IIngredient>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 40,
    },
    category: { type: String, required: true, enum: INGREDIENT_CATEGORIES, index: true },
    unit: { type: String, required: true, enum: UNIT_CODES },
    currentStock: { type: Number, required: true, default: 0, min: 0 },
    reservedStock: { type: Number, default: 0, min: 0 },
    minimumStock: { type: Number, default: 0, min: 0 },
    purchasePrice: { type: Number, default: 0, min: 0 },
    supplierName: { type: String, default: "", trim: true, maxlength: 120 },
    expiryDate: { type: Date, default: null },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

// List query: active ingredients sorted by name
IngredientSchema.index({ deletedAt: 1, name: 1 });
// Stock status checks (Phase 6 will use these heavily)
IngredientSchema.index({ currentStock: 1, minimumStock: 1 });
IngredientSchema.index({ expiryDate: 1 });

export const Ingredient: Model<IIngredient> =
  (mongoose.models.Ingredient as Model<IIngredient>) ||
  mongoose.model<IIngredient>("Ingredient", IngredientSchema);
