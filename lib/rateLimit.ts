/**
 * lib/rateLimit.ts
 *
 * IP-based rate limiting using Upstash Ratelimit.
 *
 * If UPSTASH_REDIS_REST_URL is not configured, rate limiting is
 * skipped (returns allowed=true). Safe for local development.
 */

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { headers } from "next/headers";

let ratelimit: Ratelimit | null = null;

function getRatelimit(): Ratelimit | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }

  if (!ratelimit) {
    const requests = parseInt(process.env.RATE_LIMIT_REQUESTS ?? "20", 10);
    const windowSeconds = parseInt(process.env.RATE_LIMIT_WINDOW_SECONDS ?? "60", 10);

    ratelimit = new Ratelimit({
      redis: new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      }),
      limiter: Ratelimit.slidingWindow(requests, `${windowSeconds}s`),
      analytics: true,
      prefix: "apexfares:ratelimit",
    });
  }

  return ratelimit;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

/**
 * Check rate limit for the current request.
 * Reads IP from x-forwarded-for header (set by Vercel / your proxy).
 */
export async function checkRateLimit(
  identifier?: string
): Promise<RateLimitResult> {
  const rl = getRatelimit();

  // If Redis not configured, allow all requests
  if (!rl) {
    return { allowed: true, remaining: 999, resetAt: new Date() };
  }

  // Determine IP — fallback to "anonymous" if not resolvable
  let ip = identifier;
  if (!ip) {
    const headersList = await headers();
    ip =
      headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      headersList.get("x-real-ip") ??
      "anonymous";
  }

  try {
    const result = await rl.limit(ip);
    return {
      allowed: result.success,
      remaining: result.remaining,
      resetAt: new Date(result.reset),
    };
  } catch (err) {
    console.error("[rateLimit] check error:", err);
    // Fail open — don't block requests if rate limiting breaks
    return { allowed: true, remaining: 0, resetAt: new Date() };
  }
}
