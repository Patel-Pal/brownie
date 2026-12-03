import type { OrderStatus } from "@/constants/orders";
import type { OrderSocketEvent } from "@/lib/socket/events";
import type { Permission, RoleSlug } from "@/types";

interface ActionRule {
  /** Status (or statuses) the order must currently be in for the action to apply. */
  from: OrderStatus | readonly OrderStatus[];
  to: OrderStatus;
  permission: Permission;
  event: OrderSocketEvent;
  /** Verb used in conflict messages, e.g. "accepted". */
  verb: string;
}

/**
 * Kitchen-side transitions. Cancellation has its own rule (see canCancelOrder) because
 * waiters may cancel their own brand-new orders without holding orders:cancel.
 */
export const ACTION_RULES = {
  accept: { from: "new", to: "confirmed", permission: "orders:confirm", event: "order:accepted", verb: "accepted" },
  reject: { from: "new", to: "rejected", permission: "orders:reject", event: "order:rejected", verb: "rejected" },
  preparing: { from: "confirmed", to: "preparing", permission: "orders:prepare", event: "order:preparing", verb: "started" },
  /** The chef's single "Done" button: an open order goes straight to ready, whatever step it was on. */
  ready: {
    from: ["new", "confirmed", "preparing"],
    to: "ready",
    permission: "orders:ready",
    event: "order:ready",
    verb: "marked done",
  },
} satisfies Record<string, ActionRule>;

export type KitchenAction = keyof typeof ACTION_RULES;

/** The statuses an action may start from, always as an array. */
export function actionFromStatuses(rule: { from: OrderStatus | readonly OrderStatus[] }): OrderStatus[] {
  return Array.isArray(rule.from) ? [...rule.from] : [rule.from as OrderStatus];
}

/** Statuses that can still be cancelled (before the kitchen starts preparing). */
export const CANCELLABLE_STATUSES: OrderStatus[] = ["new", "confirmed"];

export type CancelDecision =
  | { allowed: true }
  | { allowed: false; code: "ORDER_CANNOT_CANCEL" | "FORBIDDEN"; reason: string };

export function canCancelOrder(input: {
  status: OrderStatus;
  role: RoleSlug;
  isOwner: boolean;
  hasCancelPermission: boolean;
}): CancelDecision {
  if (!CANCELLABLE_STATUSES.includes(input.status)) {
    return {
      allowed: false,
      code: "ORDER_CANNOT_CANCEL",
      reason: "Preparation has already started, so this order can no longer be cancelled from the POS.",
    };
  }
  if (input.hasCancelPermission) return { allowed: true };
  if (input.role === "waiter" && input.isOwner && input.status === "new") return { allowed: true };
  return { allowed: false, code: "FORBIDDEN", reason: "You are not allowed to cancel this order." };
}
