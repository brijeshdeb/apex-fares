/**
 * app/api/flights/search/route.ts
 *
 * Main flight search API endpoint.
 *
 * GET /api/flights/search?origin=JFK&destination=LHR&...
 *
 * Validates query params, checks rate limit, checks Redis cache,
 * calls the configured flight provider, scores offers, and returns.
 */

import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { getProvider } from "@/lib/providers";
import { scoreOffers } from "@/lib/scoring/dealScore";
import { checkRateLimit } from "@/lib/rateLimit";
import { cacheGet, cacheSet, buildSearchCacheKey } from "@/lib/cache/redis";
import { SearchQueryParamsSchema } from "@/lib/validation/searchSchema";
import type { SearchApiResponse, ApiError } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  // ── Rate limit ───────────────────────────────────────────────
  const rl = await checkRateLimit();
  if (!rl.allowed) {
    return NextResponse.json<ApiError>(
      { error: "Too many requests", code: "RATE_LIMITED" },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil(
            (rl.resetAt.getTime() - Date.now()) / 1000
          ).toString(),
          "X-RateLimit-Remaining": rl.remaining.toString(),
        },
      }
    );
  }

  // ── Parse & validate query params ────────────────────────────
  const rawParams: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => {
    rawParams[k] = v;
  });

  const parsed = SearchQueryParamsSchema.safeParse(rawParams);
  if (!parsed.success) {
    const zodErr = parsed.error as ZodError;
    return NextResponse.json<ApiError>(
      {
        error: "Invalid search parameters",
        code: "VALIDATION_ERROR",
        details: zodErr.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const params = parsed.data;

  // ── Cache check ───────────────────────────────────────────────
  const cacheKey = buildSearchCacheKey({
    originCode: params.originCode,
    destinationCode: params.destinationCode,
    departureDate: params.departureDate,
    returnDate: params.returnDate,
    cabinClass: params.cabinClass,
    adults: params.adults,
    children: params.children,
    infants: params.infants,
    currency: params.currency,
    directOnly: params.directOnly,
  });

  const cached = await cacheGet<SearchApiResponse>(cacheKey);
  if (cached) {
    return NextResponse.json<SearchApiResponse>(
      { ...cached, cached: true },
      {
        headers: {
          "X-Cache": "HIT",
          "X-RateLimit-Remaining": rl.remaining.toString(),
        },
      }
    );
  }

  // ── Provider search ───────────────────────────────────────────
  const provider = getProvider();

  let result;
  try {
    result = await provider.searchFlights({
      originCode: params.originCode,
      destinationCode: params.destinationCode,
      departureDate: params.departureDate,
      returnDate: params.returnDate,
      cabinClass: params.cabinClass,
      adults: params.adults,
      children: params.children,
      infants: params.infants,
      currency: params.currency,
      tripType: params.tripType,
      directOnly: params.directOnly,
      flexibleDates: params.flexibleDates,
    });
  } catch (err) {
    console.error("[search] provider error:", err);
    return NextResponse.json<ApiError>(
      { error: "Failed to fetch flights. Please try again.", code: "PROVIDER_ERROR" },
      { status: 502 }
    );
  }

  // ── Score offers ───────────────────────────────────────────────
  const scoredOffers = scoreOffers(result.offers);

  const response: SearchApiResponse = {
    offers: scoredOffers,
    searchId: result.searchId,
    totalResults: scoredOffers.length,
    currency: params.currency,
    searchedAt: result.searchedAt.toISOString(),
    providerName: result.providerName,
    cached: false,
  };

  // ── Cache result ───────────────────────────────────────────────
  await cacheSet(cacheKey, response);

  return NextResponse.json<SearchApiResponse>(response, {
    headers: {
      "X-Cache": "MISS",
      "X-RateLimit-Remaining": rl.remaining.toString(),
    },
  });
}
