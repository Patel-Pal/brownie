import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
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
  return io;
}
