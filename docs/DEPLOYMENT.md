# Brownie Buddies — Deployment Guide

## Prerequisites

- **Node.js** 20+ (LTS)
- **MongoDB Atlas** cluster (replica set enabled — required for atomic transactions in Phase 6+)
- **Redis** instance (Upstash Redis, Redis Cloud, or managed Redis — needed for multi-instance Socket.IO adapter & shared caching)
- **Cloudinary** account for product & gallery image hosting
- **Resend** account for transactional emails

## Environment Variables

Configure all variables listed in `.env.example`:

- `MONGODB_URI`: MongoDB Atlas connection string
- `REDIS_URL`: Redis connection URI
- `JWT_SECRET`: Minimum 32-character cryptographically random secret
- `NEXT_PUBLIC_APP_URL`: Public HTTPS origin (e.g., `https://browniebuddies.in`)
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`

## Build & Production Start

```bash
npm ci
npm run typecheck
npm run lint
npm run build
npm run seed   # First-time setup (idempotent)
npm run start  # runs: tsx server.ts --prod
```

`npm start` runs a custom Node server (`server.ts`) that serves Next.js and Socket.IO on the same port. It needs `tsx` at runtime, which is listed as a devDependency. Keep `devDependencies` installed on the host (do not use `npm ci --omit=dev`), or change the start script to a compiled server build before pruning dev dependencies.

`PORT` (default `3000`) and `BB_HOST` (default `localhost`) control where the server listens. Set `BB_HOST=0.0.0.0` in containers.

## Production Hosting Notes

- Socket.IO runs in the same Node process as Next.js (path `/socket.io`). Deploy on a persistent Node.js host (**Railway**, **Render**, **Fly.io**, or **AWS ECS / EC2**) rather than stateless serverless functions, because serverless platforms cannot hold WebSocket connections.
- **Multiple instances:** set `REDIS_URL`; the Socket.IO Redis adapter then shares events across instances. Because clients connect over HTTP long-polling first and upgrade to WebSocket, a multi-instance setup needs sticky sessions at the load balancer. Without Redis, run one replica.
- **Fallback:** if the socket cannot connect (blocked proxy, serverless host), the waiter and kitchen screens poll every 5 seconds and the kitchen board shows "Auto-refresh" instead of "Live".
- Make sure the host allows WebSocket upgrades (most platforms do by default; some proxies need `Upgrade` and `Connection` headers forwarded).
- Always run behind HTTPS so `Secure` HTTP-only auth cookies are enforced automatically in `NODE_ENV=production`.
