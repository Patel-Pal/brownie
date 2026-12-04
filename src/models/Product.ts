import mongoose, { Schema, type Document, type Model } from "mongoose";
import type { ProductVariation } from "@/types";

export interface IProduct extends Document {
  name: string;
  slug: string;
  category: mongoose.Types.ObjectId;
  shortDescription: string;
  description: string;
  price: number;
  images: string[];
  variations: ProductVariation[];
  dietaryType: "veg" | "eggless" | "contains_egg";
  isAvailable: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  salesCount: number;
  tags: string[];
  preparationTimeMins: number;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ProductVariationSchema = new Schema<ProductVariation>(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    portionCount: { type: Number, default: 1, min: 1 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    shortDescription: { type: String, required: true, trim: true, maxlength: 220 },
    description: { type: String, required: true, trim: true, maxlength: 1500 },
    price: { type: Number, required: true, min: 0 },
    images: [{ type: String, trim: true }],
    variations: { type: [ProductVariationSchema], default: [] },
    dietaryType: {
      type: String,
      enum: ["veg", "eggless", "contains_egg"],
      default: "eggless",
    },
    isAvailable: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    salesCount: { type: Number, default: 0, min: 0, index: true },
    tags: [{ type: String, trim: true }],
    preparationTimeMins: { type: Number, default: 8, min: 1 },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Storefront: active products per category, sorted by featured then sales
ProductSchema.index({ deletedAt: 1, category: 1, isAvailable: 1, isFeatured: -1, salesCount: -1 });
// Admin list: all non-deleted products sorted by featured then name
ProductSchema.index({ deletedAt: 1, isFeatured: -1, name: 1 });
// Best sellers endpoint
ProductSchema.index({ deletedAt: 1, isAvailable: 1, salesCount: -1 });
// Legacy / existing kept for compatibility
ProductSchema.index({ category: 1, isAvailable: 1, deletedAt: 1 });
ProductSchema.index({ salesCount: -1, isAvailable: 1 });
ProductSchema.index({ name: "text", shortDescription: "text", tags: "text" });

export const Product: Model<IProduct> =
  (mongoose.models.Product as Model<IProduct>) ||
  mongoose.model<IProduct>("Product", ProductSchema);
