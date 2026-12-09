import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import Redis from "ioredis";
import { AUTH_COOKIE_NAME, verifyAccessToken } from "@/lib/auth";
import { roleRoom, userRoom } from "@/lib/socket/events";
import { setSocketServer } from "@/lib/socket/hub";
import type { RoleSlug } from "@/types";

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

/**
 * Attaches Socket.IO to the HTTP server. Every connection must present the same HTTP-only
 * JWT cookie used by the REST API; the verified role decides which rooms the socket joins.
 */
export function initSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    path: "/socket.io",
    serveClient: false,
  });

  io.use(async (socket, next) => {
    const token = readCookie(socket.handshake.headers.cookie, AUTH_COOKIE_NAME);
    const payload = token ? await verifyAccessToken(token) : null;
    if (!payload) {
      next(new Error("UNAUTHORIZED"));
      return;
    }
    socket.data.user = { id: payload.sub, role: payload.role, name: payload.name };
    next();
  });

  io.on("connection", (socket) => {
    const user = socket.data.user as { id: string; role: RoleSlug };
    socket.join(roleRoom(user.role));
    socket.join(userRoom(user.id));
    socket.emit("connected", { role: user.role });
  });

  setSocketServer(io);
  void attachRedisAdapter(io);
  return io;
}

/**
 * With several app instances, an event emitted on one instance must reach sockets connected to the
 * others, so the instances share events through Redis. Without REDIS_URL (or if Redis is down) the
 * server keeps working as a single instance and clients fall back to polling.
 */
async function attachRedisAdapter(io: Server): Promise<void> {
  const url = process.env.REDIS_URL?.trim();
  if (!url) return;

  const pub = new Redis(url, { maxRetriesPerRequest: null });
  const sub = pub.duplicate();
  for (const client of [pub, sub]) {
    client.on("error", (error) => console.warn("[socket] Redis adapter error:", error.message));
  }

  try {
    io.adapter(createAdapter(pub, sub));
    console.log("> Socket.IO Redis adapter enabled");
  } catch (error) {
    console.warn("[socket] Redis adapter disabled:", error instanceof Error ? error.message : error);
    pub.disconnect();
    sub.disconnect();
  }
}
