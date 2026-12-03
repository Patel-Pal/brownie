import mongoose, { Schema, type Document, type Model } from "mongoose";
import { PAYMENT_METHODS, type PaymentMethod } from "@/constants/orders";

export interface IPayment extends Document {
  order: mongoose.Types.ObjectId;
  orderNumber: string;
  receiptNumber: string;
  method: PaymentMethod;
  amount: number;
  amountReceived: number;
  changeGiven: number;
  reference: string;
  idempotencyKey: string;
  cashier: mongoose.Types.ObjectId;
  cashierName: string;
  paidAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true, unique: true },
    orderNumber: { type: String, required: true, trim: true },
    receiptNumber: { type: String, required: true, unique: true, trim: true },
    method: { type: String, enum: PAYMENT_METHODS, required: true },
    amount: { type: Number, required: true, min: 0 },
    amountReceived: { type: Number, required: true, min: 0 },
    changeGiven: { type: Number, default: 0, min: 0 },
    reference: { type: String, default: "", trim: true, maxlength: 60 },
    idempotencyKey: { type: String, required: true, unique: true, trim: true },
    cashier: { type: Schema.Types.ObjectId, ref: "User", required: true },
    cashierName: { type: String, required: true, trim: true },
    paidAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: true }
);

PaymentSchema.index({ paidAt: -1 });

export const Payment: Model<IPayment> =
  (mongoose.models.Payment as Model<IPayment>) || mongoose.model<IPayment>("Payment", PaymentSchema);
