"use client";

import { useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";

let sharedSocket: Socket | null = null;
let connected = false;
const listeners = new Set<() => void>();

/**
 * Whether this build talks to the Socket.IO server. Off on hosts that cannot run `server.ts`
 * (Vercel), where `/socket.io` does not exist; there the screens poll instead.
 * Inlined at build time from next.config.ts.
 */
export const REALTIME_ENABLED = process.env.NEXT_PUBLIC_REALTIME_ENABLED !== "false";

function setConnected(value: boolean): void {
  if (connected === value) return;
  connected = value;
  listeners.forEach((listener) => listener());
}

/**
 * One Socket.IO connection per browser tab, shared by every dashboard widget.
 * Starts with HTTP long-polling and upgrades to WebSocket, so it still connects behind
 * proxies / hosts that block WebSocket upgrades (a websocket-only client would never connect there).
 */
export function getSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io({
      path: "/socket.io",
      withCredentials: true,
      transports: ["polling", "websocket"],
      reconnectionDelayMax: 5000,
    });
    sharedSocket.on("connect", () => setConnected(true));
    sharedSocket.on("disconnect", () => setConnected(false));
    sharedSocket.on("connect_error", () => setConnected(false));
  }
  return sharedSocket;
}

function subscribe(listener: () => void): () => void {
  if (!REALTIME_ENABLED) return () => {};
  getSocket();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** True while the realtime socket is connected. Used to poll faster when it is not. */
export function useSocketConnected(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => connected,
    () => false
  );
}
