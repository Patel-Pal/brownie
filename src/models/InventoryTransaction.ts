import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { InventoryTransactionType } from "@/types";

export interface IInventoryTransaction extends Document {
  ingredient: mongoose.Types.ObjectId;
  type: InventoryTransactionType;
  /** Signed quantity in the ingredient's stock unit. */
  quantity: number;
  quantityBefore: number;
  quantityAfter: number;
  unitCost: number;
  referenceType: string;
  referenceId: string;
  notes: string;
  actorId?: mongoose.Types.ObjectId;
  actorName: string;
  actorRole: string;
  createdAt: Date;
}

const INVENTORY_TRANSACTION_TYPES: InventoryTransactionType[] = [
  "opening_stock",
  "purchase",
  "adjustment",
  "wastage",
  "consumption",
  "reservation",
  "release",
  "return",
];

const InventoryTransactionSchema = new Schema<IInventoryTransaction>(
  {
    ingredient: { type: Schema.Types.ObjectId, ref: "Ingredient", required: true },
    type: { type: String, required: true, enum: INVENTORY_TRANSACTION_TYPES },
    quantity: { type: Number, required: true },
    quantityBefore: { type: Number, required: true, min: 0 },
    quantityAfter: { type: Number, required: true, min: 0 },
    unitCost: { type: Number, default: 0, min: 0 },
    referenceType: { type: String, default: "manual" },
    referenceId: { type: String, default: "" },
    notes: { type: String, default: "", maxlength: 300 },
    actorId: { type: Schema.Types.ObjectId, ref: "User" },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

InventoryTransactionSchema.index({ ingredient: 1, createdAt: -1 });

export const InventoryTransaction: Model<IInventoryTransaction> =
  (mongoose.models.InventoryTransaction as Model<IInventoryTransaction>) ||
  mongoose.model<IInventoryTransaction>("InventoryTransaction", InventoryTransactionSchema);
