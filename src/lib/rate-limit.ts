import { getRedisClient } from "@/lib/redis";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

declare global {
  var __rateLimitStore: Map<string, RateLimitBucket> | undefined;
}

const memoryBuckets = global.__rateLimitStore ?? new Map<string, RateLimitBucket>();
global.__rateLimitStore = memoryBuckets;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

export async function checkRateLimit(
  identifier: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const key = `bb:ratelimit:${identifier}`;
  const redis = getRedisClient();

  if (redis) {
    try {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, windowSeconds);
      }
      const ttl = await redis.ttl(key);
      const resetAt = Date.now() + Math.max(ttl, 1) * 1000;
      return {
        allowed: count <= limit,
        remaining: Math.max(limit - count, 0),
        resetAt,
      };
    } catch {
      // Fallback to in-memory limiter
    }
  }

  const now = Date.now();
  const existing = memoryBuckets.get(key);
  if (!existing || now > existing.resetAt) {
    const next: RateLimitBucket = {
      count: 1,
      resetAt: now + windowSeconds * 1000,
    };
    memoryBuckets.set(key, next);
    return { allowed: true, remaining: Math.max(limit - 1, 0), resetAt: next.resetAt };
  }

  existing.count += 1;
  memoryBuckets.set(key, existing);
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(limit - existing.count, 0),
    resetAt: existing.resetAt,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "local";
}
