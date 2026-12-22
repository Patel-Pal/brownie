import mongoose from "mongoose";
import { ACTIVE_ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from "@/constants/orders";
import { DomainError } from "@/lib/errors";
import { connectDB } from "@/lib/mongodb";
import { normalizePhone } from "@/lib/phone";
import { buildOrderLines, type MenuProductSnapshot } from "@/lib/order-lines";
import { canCancelOrder, actionFromStatuses, ACTION_RULES, type KitchenAction } from "@/lib/order-status";
import { formatOrderNumber, getIstDayKey } from "@/lib/order-number";
import { hasPermission } from "@/lib/permissions";
import type { OrderEventPayload } from "@/lib/socket/events";
import { emitOrderEvent } from "@/lib/socket/hub";
import type { OrderCreateInput, OrderStatusActionInput } from "@/lib/validations/order";
import { BusinessSettings, Counter, Order, Payment, Product } from "@/models";
import { recordAuditLog } from "@/services/audit.service";
import { mapOrder, type OrderSource, type PaymentSource } from "@/services/mappers";
import type { OrderDTO, SessionUser } from "@/types";

export interface OrderContext {
  actor: SessionUser;
  ipAddress?: string;
}

export type OrderListScope = "mine" | "kitchen";

export interface OrderListParams {
  scope: OrderListScope;
  statuses?: OrderStatus[];
  search?: string;
  limit?: number;
}

function assertValidId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new DomainError("ORDER_NOT_FOUND", "Order not found.", 404);
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: number }).code === 11000;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Atomically increments a named counter and returns the new value. */
export async function nextSequence(key: string): Promise<number> {
  const counter = await Counter.findByIdAndUpdate(
    key,
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" }
  ).lean();
  return counter?.seq ?? 1;
}

/** Maps raw order documents to DTOs, attaching payments for paid orders in one query. */
export async function toOrderDTOs(docs: OrderSource[]): Promise<OrderDTO[]> {
  const paidIds = docs
    .filter((d) => d.paymentStatus === "paid")
    .map((d) => new mongoose.Types.ObjectId(d._id.toString()));
  const payments = paidIds.length
    ? await Payment.find({ order: { $in: paidIds } }).lean()
    : [];
  const byOrder = new Map(payments.map((p) => [p.order.toString(), p as unknown as PaymentSource]));
  return docs.map((doc) => mapOrder(doc, byOrder.get(doc._id.toString()) ?? null));
}

export function toOrderEventPayload(order: OrderDTO, reason = ""): OrderEventPayload {
  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    customerName: order.customerName,
    orderType: order.orderType,
    tableNumber: order.tableNumber,
    waiterId: order.waiterId,
    waiterName: order.waiterName,
    itemCount: order.itemCount,
    totalAmount: order.totalAmount,
    placedAt: order.placedAt,
    updatedAt: order.updatedAt,
    reason,
  };
}

async function loadOrderSource(orderId: string): Promise<OrderSource> {
  assertValidId(orderId);
  const doc = await Order.findById(orderId).lean();
  if (!doc) throw new DomainError("ORDER_NOT_FOUND", "Order not found.", 404);
  return doc as unknown as OrderSource;
}

function conflictError(orderNumber: string, status: OrderStatus, verb: string): DomainError {
  return new DomainError(
    "ORDER_STATUS_CONFLICT",
    `Order ${orderNumber} is already ${ORDER_STATUS_LABELS[status].toLowerCase()}, so it cannot be ${verb}. Refresh to see the latest status.`,
    409
  );
}

/**
 * Places a waiter order. Prices are always read from the database, and a repeated
 * idempotency key returns the original order instead of creating a duplicate.
 */
export async function createOrder(
  input: OrderCreateInput,
  { actor, ipAddress }: OrderContext
): Promise<{ order: OrderDTO; created: boolean }> {
  await connectDB();

  const existing = await Order.findOne({ idempotencyKey: input.idempotencyKey }).lean();
  if (existing) {
    const [order] = await toOrderDTOs([existing as unknown as OrderSource]);
    return { order, created: false };
  }

  const productIds = [...new Set(input.items.map((item) => item.productId))];
  const productDocs = await Product.find({ _id: { $in: productIds }, deletedAt: null })
    .populate("category", "name")
    .lean();

  const snapshots = new Map<string, MenuProductSnapshot>();
  for (const product of productDocs) {
    const category = product.category as unknown as { name?: string } | null;
    snapshots.set(product._id.toString(), {
      id: product._id.toString(),
      name: product.name,
      isAvailable: product.isAvailable,
      categoryName: category?.name ?? "",
      variations: product.variations.map((v) => ({
        name: v.name,
        price: v.price,
        isAvailable: v.isAvailable,
      })),
    });
  }

  const settings = await BusinessSettings.findOne({ singletonKey: "default" })
    .select("iceCreamEnabled iceCreamPrice")
    .lean();
  const iceCream = { enabled: settings?.iceCreamEnabled === true, price: settings?.iceCreamPrice ?? 0 };

  const { items, subtotal } = buildOrderLines(input.items, snapshots, iceCream);
  const now = new Date();
  const sequence = await nextSequence(`order:${getIstDayKey(now)}`);
  const orderNumber = formatOrderNumber(now, sequence);
  const customerPhone = input.customerPhone ? (normalizePhone(input.customerPhone) ?? input.customerPhone) : "";

  let createdDoc;
  try {
    createdDoc = await Order.create({
      orderNumber,
      idempotencyKey: input.idempotencyKey,
      status: "new",
      orderType: input.orderType,
      tableNumber: input.orderType === "dine_in" ? input.tableNumber : "",
      customerName: input.customerName,
      customerPhone,
      waiter: actor.id,
      waiterName: actor.name,
      items: items.map((item) => ({
        product: new mongoose.Types.ObjectId(item.productId),
        productName: item.productName,
        categoryName: item.categoryName,
        variationName: item.variationName,
        unitPrice: item.unitPrice,
        addIceCream: item.addIceCream,
        iceCreamPrice: item.iceCreamPrice,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
        instructions: item.instructions,
      })),
      specialInstructions: input.specialInstructions,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      totalAmount: subtotal,
      statusHistory: [{ status: "new", at: now, byName: actor.name, byRole: actor.role }],
      placedAt: now,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const raced = await Order.findOne({ idempotencyKey: input.idempotencyKey }).lean();
      if (raced) {
        const [order] = await toOrderDTOs([raced as unknown as OrderSource]);
        return { order, created: false };
      }
    }
    throw error;
  }

  const [order] = await toOrderDTOs([createdDoc.toObject() as unknown as OrderSource]);

  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "order.created",
    entityType: "Order",
    entityId: order.id,
    metadata: { orderNumber: order.orderNumber, totalAmount: order.totalAmount, itemCount: order.itemCount },
    ipAddress,
  });

  emitOrderEvent("order:new", toOrderEventPayload(order));
  return { order, created: true };
}

export async function listOrders(actor: SessionUser, params: OrderListParams): Promise<OrderDTO[]> {
  await connectDB();
  const filter: Record<string, unknown> = {};

  if (params.scope === "mine") {
    filter.waiter = actor.id;
  }

  if (params.scope === "kitchen") {
    filter.status = { $in: ACTIVE_ORDER_STATUSES };
    filter.placedAt = { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) };
  } else if (params.statuses && params.statuses.length > 0) {
    filter.status = { $in: params.statuses };
  }

  if (params.search) {
    const pattern = new RegExp(escapeRegex(params.search), "i");
    filter.$or = [{ orderNumber: pattern }, { customerName: pattern }, { customerPhone: pattern }];
  }

  // Kitchen scope: oldest first so the chef sees the longest-waiting order at the top.
  // All other scopes: newest first.
  const sortOrder = params.scope === "kitchen" ? { placedAt: 1 as const } : { placedAt: -1 as const };

  const docs = await Order.find(filter)
    .sort(sortOrder)
    .limit(Math.min(params.limit ?? 100, 200))
    // statusHistory is not shown in any list view. specialInstructions must stay: the kitchen card shows the order note.
    .select("-__v -statusHistory")
    .lean();

  return toOrderDTOs(docs as unknown as OrderSource[]);
}

/** Loads one order after checking the caller may view it (owner waiter, kitchen, or billing). */
export async function getOrderForActor(orderId: string, actor: SessionUser): Promise<OrderDTO> {
  await connectDB();
  const doc = await loadOrderSource(orderId);

  const seesAll = hasPermission(actor, "orders:read_all") || hasPermission(actor, "orders:kitchen_view");
  const isOwner = doc.waiter.toString() === actor.id;
  if (!seesAll && !(isOwner && hasPermission(actor, "orders:read_own"))) {
    throw new DomainError("FORBIDDEN", "You can only view orders you placed.", 403);
  }

  const [order] = await toOrderDTOs([doc]);
  return order;
}

async function cancelOrder(
  orderId: string,
  current: OrderSource,
  reason: string,
  { actor, ipAddress }: OrderContext
): Promise<OrderDTO> {
  const decision = canCancelOrder({
    status: current.status,
    role: actor.role,
    isOwner: current.waiter.toString() === actor.id,
    hasCancelPermission: hasPermission(actor, "orders:cancel"),
  });
  if (!decision.allowed) {
    throw new DomainError(decision.code, decision.reason, decision.code === "FORBIDDEN" ? 403 : 409);
  }

  const cancellationReason = reason || "Cancelled from POS";
  const updated = await Order.findOneAndUpdate(
    { _id: orderId, status: { $in: ["new", "confirmed"] } },
    {
      $set: { status: "cancelled", cancellationReason },
      $push: { statusHistory: { status: "cancelled", at: new Date(), byName: actor.name, byRole: actor.role } },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw conflictError(current.orderNumber, current.status, "cancelled");
  }

  const [order] = await toOrderDTOs([updated as unknown as OrderSource]);
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: "order.cancelled",
    entityType: "Order",
    entityId: order.id,
    metadata: { orderNumber: order.orderNumber, previousStatus: current.status, reason: cancellationReason },
    ipAddress,
  });
  emitOrderEvent("order:cancelled", toOrderEventPayload(order, cancellationReason));
  return order;
}

/** Applies a kitchen or cancellation action with an atomic from-status guard. */
export async function transitionOrder(
  orderId: string,
  input: OrderStatusActionInput,
  context: OrderContext
): Promise<OrderDTO> {
  await connectDB();
  const { actor, ipAddress } = context;

  // Check the permission before touching the order so a forbidden caller learns nothing about it.
  const rule = input.action === "cancel" ? null : ACTION_RULES[input.action as KitchenAction];
  if (rule && !hasPermission(actor, rule.permission)) {
    throw new DomainError("FORBIDDEN", `You do not have permission (${rule.permission}) to perform this action.`, 403);
  }

  const current = await loadOrderSource(orderId);

  if (!rule) {
    return cancelOrder(orderId, current, input.reason, context);
  }
  const fromStatuses = actionFromStatuses(rule);
  if (!fromStatuses.includes(current.status)) {
    throw conflictError(current.orderNumber, current.status, rule.verb);
  }

  const $set: Record<string, unknown> = { status: rule.to };
  if (rule.to === "rejected") $set.rejectionReason = input.reason;

  const updated = await Order.findOneAndUpdate(
    { _id: orderId, status: { $in: fromStatuses } },
    {
      $set,
      $push: { statusHistory: { status: rule.to, at: new Date(), byName: actor.name, byRole: actor.role } },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw conflictError(current.orderNumber, current.status, rule.verb);
  }

  const [order] = await toOrderDTOs([updated as unknown as OrderSource]);
  await recordAuditLog({
    actorId: actor.id,
    actorName: actor.name,
    actorRole: actor.role,
    action: `order.${input.action}`,
    entityType: "Order",
    entityId: order.id,
    metadata: {
      orderNumber: order.orderNumber,
      from: current.status,
      to: rule.to,
      ...(input.reason ? { reason: input.reason } : {}),
    },
    ipAddress,
  });
  emitOrderEvent(rule.event, toOrderEventPayload(order, input.reason));
  return order;
}
