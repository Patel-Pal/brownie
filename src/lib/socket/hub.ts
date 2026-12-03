import type { Server } from "socket.io";
import {
  NOTIFICATION_EVENT,
  OPERATIONS_ROLES,
  roleRoom,
  userRoom,
  type NotificationPayload,
  type OrderEventPayload,
  type OrderSocketEvent,
} from "@/lib/socket/events";
import type { RoleSlug } from "@/types";

declare global {
  var __bbSocketServer: Server | undefined;
}

/**
 * Process-wide socket hub. Route handlers call the emit helpers below; when the app runs
 * without the custom Socket.IO server (e.g. `next start` directly) these become no-ops and
 * clients still recover through their query refetch intervals.
 */
export function setSocketServer(io: Server): void {
  global.__bbSocketServer = io;
}

export function getSocketServer(): Server | undefined {
  return global.__bbSocketServer;
}

export function emitOrderEvent(event: OrderSocketEvent, payload: OrderEventPayload): void {
  const io = getSocketServer();
  if (!io) return;
  const rooms = [...OPERATIONS_ROLES.map(roleRoom), userRoom(payload.waiterId)];
  io.to(rooms).emit(event, payload);
}

export function emitNotification(payload: NotificationPayload, roles: RoleSlug[] = OPERATIONS_ROLES): void {
  const io = getSocketServer();
  if (!io) return;
  io.to(roles.map(roleRoom)).emit(NOTIFICATION_EVENT, payload);
}
