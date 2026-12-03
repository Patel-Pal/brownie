"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import { ORDER_SOCKET_EVENTS, NOTIFICATION_EVENT, type NotificationPayload, type OrderEventPayload, type OrderSocketEvent } from "@/lib/socket/events";

let sharedSocket: Socket | null = null;

/** One Socket.IO connection per browser tab, shared by every dashboard widget. */
function getSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io({
      path: "/socket.io",
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnectionDelayMax: 5000,
    });
  }
  return sharedSocket;
}

export interface OrderRealtimeHandlers {
  onOrderEvent?: (event: OrderSocketEvent, payload: OrderEventPayload) => void;
  onNotification?: (payload: NotificationPayload) => void;
}

/**
 * Subscribes to live order events. Each event refetches the order queries from MongoDB
 * (the socket is never the source of truth). A reconnect also refetches, which recovers
 * any updates missed while the connection was down.
 */
export function useOrderRealtime(handlers: OrderRealtimeHandlers = {}) {
  const queryClient = useQueryClient();
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    const socket = getSocket();
    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    };

    const orderListeners = ORDER_SOCKET_EVENTS.map((event) => {
      const listener = (payload: OrderEventPayload) => {
        refresh();
        handlersRef.current.onOrderEvent?.(event, payload);
      };
      socket.on(event, listener);
      return { event, listener };
    });

    const notificationListener = (payload: NotificationPayload) => {
      handlersRef.current.onNotification?.(payload);
    };
    socket.on(NOTIFICATION_EVENT, notificationListener);

    const onConnect = () => refresh();
    socket.on("connect", onConnect);

    return () => {
      for (const { event, listener } of orderListeners) socket.off(event, listener);
      socket.off(NOTIFICATION_EVENT, notificationListener);
      socket.off("connect", onConnect);
    };
  }, [queryClient]);
}
