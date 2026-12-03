import mongoose from "mongoose";
import { getIstDayKey, formatReceiptNumber } from "@/lib/order-number";
import { calculateBill, roundMoney } from "@/lib/billing";
import { runInTransaction } from "@/lib/db-transaction";
import { DomainError } from "@/lib/errors";
import { connectDB } from "@/lib/mongodb";
import { assertOrderAccess } from "@/lib/order-access";
import { hasPermission } from "@/lib/permissions";
import { emitOrderEvent } from "@/lib/socket/hub";
import type { BillInput, PaymentInput } from "@/lib/validations/order";
import { BusinessSettings, Order, Payment } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import { nextSequence, toOrderDTOs, toOrderEventPayload, type OrderContext } from "@/services/order.service";
import type { OrderSource } from "@/services/mappers";
import type { OrderDTO, SessionUser } from "@/types";

const DEFAULT_TAX_PERCENTAGE = 5;

async function getTaxPercentage(): Promise<number> {
  const settings = await BusinessSettings.findOne({ singletonKey: "default" }).lean();
  if (settings?.gstEnabled === false) return 0;
  return typeof settings?.taxPercentage === "number" ? settings.taxPercentage : DEFAULT_TAX_PERCENTAGE;
}

async function loadOrderOr404(orderId: string): Promise<OrderSource> {
  if (!mongoose.isValidObjectId(orderId)) {
    throw new DomainError("ORDER_NOT_FOUND", "Order not found.", 404);
  }
  const doc = await Order.findById(orderId).lean();
  if (!doc) throw new DomainError("ORDER_NOT_FOUND", "Order not found.", 404);
  return doc as unknown as OrderSource;
}

function assertCanBill(actor: SessionUser, discountType: BillInput["discountType"]): void {
  if (!hasPermission(actor, "billing:generate")) {
    throw new DomainError("FORBIDDEN", "You do not have permission to generate bills.", 403);
  }
  if (discountType !== "none" && !hasPermission(actor, "billing:apply_discount")) {
    throw new DomainError("FORBIDDEN", "You are not authorised to apply discounts.", 403);
  }
}

/**
 * Generates (or regenerates) the bill for a ready order. Totals are always recomputed from
 * the stored item snapshots, so the client-side preview is never trusted.
 */
export async function saveBill(orderId: string, input: BillInput, { actor, ipAddress }: OrderContext): Promise<OrderDTO> {
  await connectDB();
  assertCanBill(actor, input.discountType);

  const current = await loadOrderOr404(orderId);
  assertOrderAccess(actor, current, "bill");
  if (current.paymentStatus === "paid") {
    throw new DomainError("ALREADY_PAID", "This order has already been paid.", 409);
  }
  if (current.status !== "ready") {
    throw new DomainError(
      "ORDER_NOT_READY",
      `Bills can be generated once the order is ready. ${current.orderNumber} is currently ${current.status}.`,
      409
    );
  }

  const taxPercentage = await getTaxPercentage();
  const discountValue = input.discountType === "none" ? 0 : input.discountValue;
  const discountReason = input.discountType === "none" ? "" : input.discountReason;
  const bill = calculateBill({
    subtotal: current.subtotal,
    discountType: input.discountType,
    discountValue,
    taxPercentage,
  });

  const updated = await Order.findOneAndUpdate(
    { _id: orderId, status: "ready", paymentStatus: "unpaid" },
    {
      $set: {
        discountType: input.discountType,
        discountValue,
        discountAmount: bill.discountAmount,
        discountReason,
        taxPercentage: bill.taxPercentage,
        taxAmount: bill.taxAmount,
        totalAmount: bill.totalAmount,
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw new DomainError("ORDER_NOT_READY", "The order changed while the bill was being generated. Please retry.", 409);
  }

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "billing.updated",
    entityType: "Order",
    entityId: orderId,
    metadata: {
      orderNumber: current.orderNumber,
      discountType: input.discountType,
      discountValue,
      discountAmount: bill.discountAmount,
      discountReason,
      totalAmount: bill.totalAmount,
    },
    ipAddress,
  });

  const [order] = await toOrderDTOs([updated as unknown as OrderSource]);
  return order;
}

export interface PaymentResult {
  order: OrderDTO;
  /** False when the same idempotency key was already processed. */
  created: boolean;
}

/**
 * Records a single payment and completes the order atomically. The payment is only accepted
 * while the order is ready and unpaid, and the idempotency key makes retries safe.
 */
export async function recordPayment(
  orderId: string,
  input: PaymentInput,
  { actor, ipAddress }: OrderContext
): Promise<PaymentResult> {
  await connectDB();
  if (!hasPermission(actor, "payments:record") || !hasPermission(actor, "orders:complete")) {
    throw new DomainError("FORBIDDEN", "You do not have permission to record payments.", 403);
  }

  const replay = await Payment.findOne({ idempotencyKey: input.idempotencyKey }).lean();
  if (replay) {
    if (String(replay.order) !== orderId) {
      throw new DomainError("IDEMPOTENCY_CONFLICT", "This payment request was already used for another order.", 409);
    }
    const replayed = await loadOrderOr404(orderId);
    assertOrderAccess(actor, replayed, "collect payment for");
    const [order] = await toOrderDTOs([replayed]);
    return { order, created: false };
  }

  const current = await loadOrderOr404(orderId);
  assertOrderAccess(actor, current, "collect payment for");
  if (current.paymentStatus === "paid") {
    throw new DomainError("ALREADY_PAID", "This order has already been paid.", 409);
  }

  const total = roundMoney(current.totalAmount);
  if (roundMoney(input.expectedTotal) !== total) {
    throw new DomainError("BILL_CHANGED", "The bill total has changed. Refresh the bill and confirm the amount.", 409);
  }

  const isCash = input.method === "cash";
  const received = isCash ? roundMoney(input.amountReceived) : total;
  if (received < total) {
    throw new DomainError("INSUFFICIENT_AMOUNT", "Amount received is less than the bill total.", 422);
  }
  const changeGiven = roundMoney(received - total);

  const now = new Date();
  const receiptSequence = await nextSequence(`receipt:${getIstDayKey(now)}`);
  const receiptNumber = formatReceiptNumber(now, receiptSequence);

  const result = await runInTransaction(async (session) => {
    const latest = await Order.findById(orderId).session(session).lean();
    if (!latest) throw new DomainError("ORDER_NOT_FOUND", "Order not found.", 404);
    if (latest.paymentStatus === "paid") throw new DomainError("ALREADY_PAID", "This order has already been paid.", 409);
    if (latest.status !== "ready") {
      throw new DomainError("ORDER_NOT_READY", `${latest.orderNumber} is ${latest.status}; payment is accepted once it is ready.`, 409);
    }
    if (roundMoney(latest.totalAmount) !== total) {
      throw new DomainError("BILL_CHANGED", "The bill total has changed. Refresh the bill and confirm the amount.", 409);
    }

    const updated = await Order.findOneAndUpdate(
      { _id: orderId, status: "ready", paymentStatus: "unpaid" },
      {
        $set: { status: "completed", paymentStatus: "paid", receiptNumber, completedAt: now },
        $push: { statusHistory: { status: "completed", at: now, byName: actor.name, byRole: actor.role } },
      },
      { session, returnDocument: "after" }
    ).lean();
    if (!updated) throw new DomainError("ALREADY_PAID", "This order has already been paid.", 409);

    await Payment.create(
      [
        {
          order: new mongoose.Types.ObjectId(orderId),
          orderNumber: updated.orderNumber,
          receiptNumber,
          method: input.method,
          amount: total,
          amountReceived: received,
          changeGiven,
          reference: input.reference,
          idempotencyKey: input.idempotencyKey,
          cashier: actor.id,
          cashierName: actor.name,
          paidAt: now,
        },
      ],
      { session }
    );

    return updated;
  });

  const [order] = await toOrderDTOs([result as unknown as OrderSource]);

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "payment.recorded",
    entityType: "Order",
    entityId: orderId,
    metadata: {
      orderNumber: order.orderNumber,
      receiptNumber,
      method: input.method,
      amount: total,
      discountAmount: order.discountAmount,
      taxAmount: order.taxAmount,
    },
    ipAddress,
  });

  emitOrderEvent("order:completed", toOrderEventPayload(order));
  return { order, created: true };
}

export interface ReceiptStoreInfo {
  storeName: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  gstNumber: string;
  footerMessage: string;
  currencySymbol: string;
}

export interface ReceiptData {
  order: OrderDTO;
  store: ReceiptStoreInfo;
}

/** Receipt data for a paid order. Uses the stored totals and item snapshots only. */
export async function getReceiptData(orderId: string, actor: SessionUser): Promise<ReceiptData> {
  await connectDB();
  if (!hasPermission(actor, "receipts:print")) {
    throw new DomainError("FORBIDDEN", "You do not have permission to print receipts.", 403);
  }

  const doc = await loadOrderOr404(orderId);
  assertOrderAccess(actor, doc, "print receipts for");
  if (doc.paymentStatus !== "paid") {
    throw new DomainError("RECEIPT_UNAVAILABLE", "Receipts are available once the order is paid.", 409);
  }

  const [order] = await toOrderDTOs([doc]);
  const settings = await BusinessSettings.findOne({ singletonKey: "default" }).lean();

  return {
    order,
    store: {
      storeName: settings?.storeName ?? "Brownie Buddies",
      tagline: settings?.tagline ?? "",
      address: settings?.address ?? "",
      city: settings?.city ?? "",
      phone: settings?.phone ?? "",
      gstNumber: settings?.gstNumber ?? "",
      footerMessage: settings?.receiptFooterMessage ?? "",
      currencySymbol: settings?.currencySymbol ?? "₹",
    },
  };
}
