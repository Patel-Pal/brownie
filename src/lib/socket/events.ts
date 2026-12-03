import type { OrderStatus } from "@/constants/orders";
import type { RoleSlug } from "@/types";

/**
 * Socket.IO contract shared by the server hub and browser clients.
 * Sockets are push-only: every state change is persisted through an authenticated
 * REST route first, and the socket merely tells clients to refetch from MongoDB.
 */
export const ORDER_SOCKET_EVENTS = [
  "order:new",
  "order:accepted",
  "order:rejected",
  "order:preparing",
  "order:ready",
  "order:completed",
  "order:cancelled",
] as const;
export type OrderSocketEvent = (typeof ORDER_SOCKET_EVENTS)[number];

export const NOTIFICATION_EVENT = "notification:new" as const;

export function roleRoom(role: RoleSlug): string {
  return `role:${role}`;
}

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

/** Roles that always receive every order event (kitchen, billing and admin oversight). */
export const OPERATIONS_ROLES: RoleSlug[] = ["admin", "chef"];

export interface OrderEventPayload {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  customerName: string;
  orderType: string;
  tableNumber: string;
  waiterId: string;
  waiterName: string;
  itemCount: number;
  totalAmount: number;
  placedAt: string;
  updatedAt: string;
  /** Rejection or cancellation reason when applicable. */
  reason: string;
}

export interface NotificationPayload {
  id: string;
  title: string;
  message: string;
  level: "info" | "success" | "warning" | "error";
  createdAt: string;
}
