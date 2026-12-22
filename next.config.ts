import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Vercel cannot run the custom Socket.IO server (server.ts), so realtime is off there and the
    // waiter / kitchen screens poll every few seconds. Override with NEXT_PUBLIC_REALTIME_ENABLED.
    NEXT_PUBLIC_REALTIME_ENABLED:
      process.env.NEXT_PUBLIC_REALTIME_ENABLED ?? (process.env.VERCEL ? "false" : "true"),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
      ],
    },
  ],
};

export default nextConfig;
