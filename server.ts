import { createServer } from "node:http";
import { AsyncLocalStorage } from "node:async_hooks";

// Next's runtime expects AsyncLocalStorage on globalThis before its app-render modules load.
// The `next` CLI normally sets this up; a custom server must do it explicitly.
if (typeof (globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage !== "function") {
  (globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage = AsyncLocalStorage;
}

/**
 * Brownie Buddies HTTP server: Next.js (pages + route handlers) and Socket.IO share one port
 * so real-time events can use the same HTTP-only cookie authentication.
 *
 *   npm run dev    -> development mode with hot reload
 *   npm start      -> production mode (run `npm run build` first)
 */
async function main(): Promise<void> {
  const dev = !process.argv.includes("--prod");
  // Set before loading Next and the app modules so both see the correct mode.
  Object.assign(process.env, { NODE_ENV: dev ? "development" : "production" });

  const hostname = process.env.BB_HOST?.trim() || "localhost";
  const port = Number(process.env.PORT ?? 3000);

  // Loaded lazily with require() on purpose: Next and the socket module must run only after the
  // NODE_ENV and AsyncLocalStorage setup above, which a static import would hoist above.
  /* eslint-disable @typescript-eslint/no-require-imports */
  const next = require("next") as typeof import("next").default;
  const { initSocketServer } = require("./src/lib/socket/init") as typeof import("./src/lib/socket/init");
  /* eslint-enable @typescript-eslint/no-require-imports */

  const app = next({ dev, hostname, port });
  const handle = app.getRequestHandler();
  await app.prepare();

  const server = createServer((req, res) => {
    void handle(req, res);
  });

  initSocketServer(server);

  server.listen(port, hostname, () => {
    console.log(
      `> Brownie Buddies ready on http://${hostname}:${port} (${dev ? "development" : "production"}, Socket.IO enabled)`
    );
  });
}

main().catch((error) => {
  console.error("Failed to start Brownie Buddies server:", error);
  process.exit(1);
});
