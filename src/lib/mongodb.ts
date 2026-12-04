import mongoose from "mongoose";

declare global {
  var __mongooseCache:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

const cached = global.__mongooseCache ?? { conn: null, promise: null };
global.__mongooseCache = cached;

export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim();
  return Boolean(uri && !uri.includes("<username>"));
}

export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri || uri.includes("<username>")) {
    throw new Error(
      "MONGODB_URI is not configured. Set a valid MongoDB Atlas or local MongoDB connection string in .env.local."
    );
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        // Increased pool — each order/kitchen/billing route can get a slot without waiting
        maxPoolSize: 20,
        minPoolSize: 5,
        // How long a request can wait for a free connection from the pool
        waitQueueTimeoutMS: 10000,
        // How long to wait for the initial server selection
        serverSelectionTimeoutMS: 10000,
        // Keep connections alive to avoid TCP teardown latency between requests
        socketTimeoutMS: 45000,
        heartbeatFrequencyMS: 10000,
      })
      .then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
}

export async function tryConnectDB(): Promise<typeof mongoose | null> {
  if (!isMongoConfigured()) return null;
  try {
    return await connectDB();
  } catch {
    return null;
  }
}

export function getMongoConnectionState(): "connected" | "connecting" | "disconnected" | "unconfigured" {
  if (!isMongoConfigured()) return "unconfigured";
  switch (mongoose.connection.readyState) {
    case 1:
      return "connected";
    case 2:
      return "connecting";
    default:
      return "disconnected";
  }
}
