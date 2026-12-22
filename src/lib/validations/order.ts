import { z } from "zod";
import {
  DISCOUNT_TYPES,
  ORDER_ACTIONS,
  ORDER_TYPES,
  PAYMENT_METHODS,
} from "@/constants/orders";
import { normalizePhone } from "@/lib/phone";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid identifier.");

export const orderItemSchema = z.object({
  productId: objectIdSchema,
  variationName: z.string().trim().min(1, "Choose a size or variation.").max(80),
  quantity: z
    .number({ message: "Enter a quantity." })
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(50, "Quantity cannot exceed 50 per item."),
  instructions: z.string().trim().max(200, "Keep item notes under 200 characters.").default(""),
  /** The waiter's yes/no choice. The price is never sent by the client; the server reads it from settings. */
  addIceCream: z.boolean().default(false),
});

export const orderCreateSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(80),
  customerName: z.string().trim().min(2, "Enter the customer name.").max(80),
  customerPhone: z
    .string()
    .trim()
    .default("")
    .refine(
      (value) => value === "" || normalizePhone(value) !== null,
      "Enter a valid mobile number (10 to 13 digits) or leave it empty."
    ),
  orderType: z.enum(ORDER_TYPES),
  /** Optional: dine-in orders are identified by customer name, a table is only a bonus. */
  tableNumber: z.string().trim().max(10, "Table number is too long.").default(""),
  specialInstructions: z.string().trim().max(300, "Keep order notes under 300 characters.").default(""),
  items: z.array(orderItemSchema).min(1, "Add at least one item to the order.").max(40),
});

export const orderStatusActionSchema = z
  .object({
    action: z.enum(ORDER_ACTIONS),
    reason: z.string().trim().max(200, "Keep the reason under 200 characters.").default(""),
  })
  .superRefine((value, ctx) => {
    if (value.action === "reject") {
      if (value.reason.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["reason"],
          message: "A rejection reason is required.",
        });
      }
    }
  });

export const billSchema = z
  .object({
    discountType: z.enum(DISCOUNT_TYPES),
    discountValue: z.number({ message: "Enter a discount value." }).min(0).max(1000000).default(0),
    discountReason: z.string().trim().max(200).default(""),
  })
  .superRefine((value, ctx) => {
    if (value.discountType === "percentage" && value.discountValue > 100) {
      ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Percentage cannot exceed 100." });
    }
    if (value.discountType !== "none") {
      if (value.discountValue <= 0) {
        ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Enter a discount greater than zero." });
      }
      if (value.discountReason.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["discountReason"],
          message: "Give a short reason for the discount.",
        });
      }
    }
  });

export const paymentSchema = z.object({
  method: z.enum(PAYMENT_METHODS),
  amountReceived: z.number({ message: "Enter the amount received." }).min(0).max(10000000),
  reference: z.string().trim().max(60, "Reference is too long.").default(""),
  expectedTotal: z.number({ message: "Bill total is missing." }).min(0),
  idempotencyKey: z.string().trim().min(8).max(80),
});

export const kitchenIngredientReportSchema = z.object({
  ingredientId: objectIdSchema,
  note: z.string().trim().min(3, "Describe what is unavailable.").max(200),
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
export type OrderStatusActionInput = z.infer<typeof orderStatusActionSchema>;
export type BillInput = z.infer<typeof billSchema>;
export type PaymentInput = z.infer<typeof paymentSchema>;
export type KitchenIngredientReportInput = z.infer<typeof kitchenIngredientReportSchema>;
