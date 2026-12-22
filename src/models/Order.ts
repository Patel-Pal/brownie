import mongoose, { Schema, type Document, type Model } from "mongoose";
import {
  DISCOUNT_TYPES,
  ORDER_STATUSES,
  ORDER_TYPES,
  type DiscountType,
  type OrderStatus,
  type OrderType,
} from "@/constants/orders";

export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  productName: string;
  categoryName: string;
  variationName: string;
  unitPrice: number;
  addIceCream: boolean;
  iceCreamPrice: number;
  quantity: number;
  lineTotal: number;
  instructions: string;
}

export interface IOrderStatusEntry {
  status: OrderStatus;
  at: Date;
  byName: string;
  byRole: string;
}

export interface IOrder extends Document {
  orderNumber: string;
  idempotencyKey?: string;
  status: OrderStatus;
  orderType: OrderType;
  tableNumber: string;
  customerName: string;
  customerPhone: string;
  waiter: mongoose.Types.ObjectId;
  waiterName: string;
  items: IOrderItem[];
  specialInstructions: string;
  itemCount: number;
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  discountReason: string;
  taxPercentage: number;
  taxAmount: number;
  totalAmount: number;
  paymentStatus: "unpaid" | "paid";
  receiptNumber?: string;
  rejectionReason: string;
  cancellationReason: string;
  statusHistory: IOrderStatusEntry[];
  placedAt: Date;
  completedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true, trim: true },
    categoryName: { type: String, default: "", trim: true },
    variationName: { type: String, required: true, trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    addIceCream: { type: Boolean, default: false },
    iceCreamPrice: { type: Number, default: 0, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
    instructions: { type: String, default: "", trim: true, maxlength: 200 },
  },
  { _id: false }
);

const StatusEntrySchema = new Schema<IOrderStatusEntry>(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    at: { type: Date, required: true, default: () => new Date() },
    byName: { type: String, required: true },
    byRole: { type: String, required: true },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, trim: true },
    idempotencyKey: { type: String, unique: true, sparse: true, trim: true },
    status: { type: String, enum: ORDER_STATUSES, default: "new", required: true },
    orderType: { type: String, enum: ORDER_TYPES, required: true },
    tableNumber: { type: String, default: "", trim: true, maxlength: 10 },
    customerName: { type: String, required: true, trim: true, maxlength: 80 },
    customerPhone: { type: String, default: "", trim: true, maxlength: 16 },
    waiter: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    waiterName: { type: String, required: true, trim: true },
    items: { type: [OrderItemSchema], validate: [(v: unknown[]) => v.length > 0, "At least one item is required."] },
    specialInstructions: { type: String, default: "", trim: true, maxlength: 300 },
    itemCount: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
    discountType: { type: String, enum: DISCOUNT_TYPES, default: "none" },
    discountValue: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    discountReason: { type: String, default: "", trim: true, maxlength: 200 },
    taxPercentage: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, enum: ["unpaid", "paid"], default: "unpaid", index: true },
    receiptNumber: { type: String, unique: true, sparse: true },
    rejectionReason: { type: String, default: "", trim: true, maxlength: 200 },
    cancellationReason: { type: String, default: "", trim: true, maxlength: 200 },
    statusHistory: { type: [StatusEntrySchema], default: [] },
    placedAt: { type: Date, required: true, default: () => new Date() },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Waiter "My orders" panel — filters by waiter + status + time
OrderSchema.index({ waiter: 1, status: 1, placedAt: -1 });
// Waiter order list without status filter (History tab)
OrderSchema.index({ waiter: 1, placedAt: -1 });
// Kitchen display — active statuses ordered oldest-first so the chef sees oldest first
OrderSchema.index({ status: 1, placedAt: 1 });
// General status + time filter (admin views, billing)
OrderSchema.index({ status: 1, placedAt: -1 });
// Payment lookup for completed orders
OrderSchema.index({ paymentStatus: 1, status: 1 });
// Search by customer fields
OrderSchema.index({ customerPhone: 1 });
OrderSchema.index({ customerName: 1 });
// Receipt lookup
OrderSchema.index({ receiptNumber: 1 });

export const Order: Model<IOrder> =
  (mongoose.models.Order as Model<IOrder>) || mongoose.model<IOrder>("Order", OrderSchema);
