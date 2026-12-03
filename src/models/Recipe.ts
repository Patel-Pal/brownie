import mongoose, { Schema, type Document, type Model } from "mongoose";
import { UNIT_CODES, type UnitCode } from "@/lib/units";

export interface IRecipeLine {
  ingredient: mongoose.Types.ObjectId;
  quantity: number;
  unit: UnitCode;
}

export interface IRecipe extends Document {
  product: mongoose.Types.ObjectId;
  name: string;
  /** Number of portions (e.g. brownie pieces) one batch produces. */
  batchYield: number;
  notes: string;
  isDefault: boolean;
  lines: IRecipeLine[];
  version: number;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const RecipeLineSchema = new Schema<IRecipeLine>(
  {
    ingredient: { type: Schema.Types.ObjectId, ref: "Ingredient", required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, enum: UNIT_CODES },
  },
  { _id: false }
);

const RecipeSchema = new Schema<IRecipe>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    batchYield: { type: Number, required: true, min: 1 },
    notes: { type: String, default: "", trim: true, maxlength: 500 },
    isDefault: { type: Boolean, default: false },
    lines: { type: [RecipeLineSchema], default: [] },
    version: { type: Number, default: 1, min: 1 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

RecipeSchema.index({ product: 1, deletedAt: 1, isDefault: -1 });
RecipeSchema.index({ "lines.ingredient": 1, deletedAt: 1 });

export const Recipe: Model<IRecipe> =
  (mongoose.models.Recipe as Model<IRecipe>) || mongoose.model<IRecipe>("Recipe", RecipeSchema);
