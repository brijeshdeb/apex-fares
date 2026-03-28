/**
 * app/api/airports/route.ts
 *
 * Airport autocomplete endpoint.
 *
 * GET /api/airports?q=london&limit=8
 *
 * Returns matching airports from the configured provider.
 * Results are cached aggressively (airports rarely change).
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getProvider } from "@/lib/providers";
import { cacheGet, cacheSet } from "@/lib/cache/redis";
import type { AirportApiResponse, ApiError } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const QuerySchema = z.object({
  q: z.string().min(1).max(100).trim(),
  limit: z.coerce.number().int().min(1).max(20).default(8),
});

export async function GET(req: NextRequest) {
  const raw = {
    q: req.nextUrl.searchParams.get("q") ?? "",
    limit: req.nextUrl.searchParams.get("limit") ?? "8",
  };

  const parsed = QuerySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json<ApiError>(
      { error: "Invalid query", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const { q, limit } = parsed.data;

  // Cache key for airport suggestions — very long TTL (1 hour)
  const cacheKey = `airports:${q.toLowerCase()}:${limit}`;
  const cached = await cacheGet<AirportApiResponse>(cacheKey);
  if (cached) {
    return NextResponse.json<AirportApiResponse>(cached, {
      headers: { "X-Cache": "HIT" },
    });
  }

  const provider = getProvider();
  let suggestions;
  try {
    suggestions = await provider.getAirports(q, limit);
  } catch (err) {
    console.error("[airports] provider error:", err);
    return NextResponse.json<ApiError>(
      { error: "Failed to fetch airports", code: "PROVIDER_ERROR" },
      { status: 502 }
    );
  }

  const response: AirportApiResponse = {
    airports: suggestions.map((s) => ({
      iataCode: s.iataCode,
      name: s.name,
      city: s.city,
      country: s.country,
      countryCode: s.countryCode,
    })),
  };

  // Cache for 1 hour — airport data is stable
  await cacheSet(cacheKey, response, 3600);

  return NextResponse.json<AirportApiResponse>(response, {
    headers: { "X-Cache": "MISS" },
  });
}
