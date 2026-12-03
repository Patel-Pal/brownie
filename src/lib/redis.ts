import Redis from "ioredis";

interface MemoryCacheEntry {
  value: string;
  expiresAt: number;
}

declare global {
  var __redisClient: Redis | null | undefined;
  var __memoryCache: Map<string, MemoryCacheEntry> | undefined;
  var __redisFailed: boolean | undefined;
}

const memoryCache = global.__memoryCache ?? new Map<string, MemoryCacheEntry>();
global.__memoryCache = memoryCache;

export const CACHE_KEYS = {
  PUBLIC_LANDING: "bb:public:landing",
  PUBLIC_MENU: "bb:public:menu",
  CATEGORIES: "bb:categories:active",
  SETTINGS: "bb:settings:store",
} as const;

export const CACHE_TTL = {
  PUBLIC_LANDING: 120,
  PUBLIC_MENU: 120,
  CATEGORIES: 300,
  SETTINGS: 300,
} as const;

function getRedisClient(): Redis | null {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl || global.__redisFailed) {
    return null;
  }

  if (global.__redisClient) {
    return global.__redisClient;
  }

  try {
    const client = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 2000,
      retryStrategy: () => null,
    });

    client.on("error", () => {
      global.__redisFailed = true;
      client.disconnect();
      global.__redisClient = null;
    });

    global.__redisClient = client;
    return client;
  } catch {
    global.__redisFailed = true;
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const raw = await redis.get(key);
      if (raw) return JSON.parse(raw) as T;
    } catch {
      // Fallback to in-memory cache below
    }
  }

  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return JSON.parse(entry.value) as T;
}

export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<void> {
  const serialized = JSON.stringify(value);
  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(key, serialized, "EX", ttlSeconds);
      return;
    } catch {
      // Fallback to in-memory cache below
    }
  }

  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDelete(...keys: string[]): Promise<void> {
  const redis = getRedisClient();
  if (redis && keys.length > 0) {
    try {
      await redis.del(...keys);
    } catch {
      // Ignore Redis failure and clear local cache
    }
  }
  for (const key of keys) {
    memoryCache.delete(key);
  }
}

export async function getRedisStatus(): Promise<"connected" | "memory-fallback"> {
  const redis = getRedisClient();
  if (!redis) return "memory-fallback";
  try {
    const pong = await redis.ping();
    return pong === "PONG" ? "connected" : "memory-fallback";
  } catch {
    return "memory-fallback";
  }
}

/** Clears every cache that depends on categories, products or their availability. */
export async function invalidateMenuCache(): Promise<void> {
  await cacheDelete(CACHE_KEYS.PUBLIC_LANDING, CACHE_KEYS.CATEGORIES, CACHE_KEYS.PUBLIC_MENU);
}

export { getRedisClient };
