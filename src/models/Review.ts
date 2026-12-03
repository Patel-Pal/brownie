import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IReview extends Document {
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  rating: number;
  comment: string;
  orderReference?: string;
  status: "pending" | "approved" | "rejected";
  isVerified: boolean;
  moderatedBy?: mongoose.Types.ObjectId;
  moderatedAt?: Date;
  ipHash?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 80 },
    customerEmail: { type: String, lowercase: true, trim: true },
    customerPhone: { type: String, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 800 },
    orderReference: { type: String, trim: true, maxlength: 40 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    isVerified: { type: Boolean, default: false },
    moderatedBy: { type: Schema.Types.ObjectId, ref: "User" },
    moderatedAt: { type: Date },
    ipHash: { type: String, select: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

ReviewSchema.index({ status: 1, createdAt: -1 });
ReviewSchema.index({ customerEmail: 1, createdAt: -1 });
ReviewSchema.index({ customerPhone: 1, createdAt: -1 });

export const Review: Model<IReview> =
  (mongoose.models.Review as Model<IReview>) ||
  mongoose.model<IReview>("Review", ReviewSchema);
