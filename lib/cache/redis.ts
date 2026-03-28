/**
 * lib/cache/redis.ts
 *
 * Upstash Redis client for search result caching.
 *
 * If UPSTASH_REDIS_REST_URL is not set, all cache operations
 * are silently skipped (no-op). This makes Redis optional for local dev.
 */

import { Redis } from "@upstash/redis";

// Singleton Redis client — only created if env vars are present
let redis: Redis | null = null;

function getRedis(): Redis | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }

  if (!redis) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }

  return redis;
}

const DEFAULT_TTL = parseInt(process.env.SEARCH_CACHE_TTL_SECONDS ?? "300", 10);

/**
 * Get a cached value by key.
 * Returns null if not found or if Redis is not configured.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedis();
  if (!client) return null;

  try {
    return await client.get<T>(key);
  } catch (err) {
    console.error("[cache] GET error:", err);
    return null;
  }
}

/**
 * Set a value in cache with optional TTL (seconds).
 * No-op if Redis is not configured.
 */
export async function cacheSet<T>(
  key: string,
  value: T,
  ttlSeconds: number = DEFAULT_TTL
): Promise<void> {
  const client = getRedis();
  if (!client) return;

  try {
    await client.set(key, value, { ex: ttlSeconds });
  } catch (err) {
    console.error("[cache] SET error:", err);
  }
}

/**
 * Delete a key from cache.
 */
export async function cacheDelete(key: string): Promise<void> {
  const client = getRedis();
  if (!client) return;

  try {
    await client.del(key);
  } catch (err) {
    console.error("[cache] DEL error:", err);
  }
}

/**
 * Build a consistent cache key for flight searches.
 */
export function buildSearchCacheKey(params: {
  originCode: string;
  destinationCode: string;
  departureDate: string;
  returnDate?: string;
  cabinClass: string;
  adults: number;
  children: number;
  infants: number;
  currency: string;
  directOnly?: boolean;
}): string {
  const parts = [
    "search",
    params.originCode,
    params.destinationCode,
    params.departureDate,
    params.returnDate ?? "none",
    params.cabinClass,
    `a${params.adults}c${params.children}i${params.infants}`,
    params.currency,
    params.directOnly ? "direct" : "any",
  ];
  return parts.join(":");
}
