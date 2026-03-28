/**
 * SearchResults — server component.
 *
 * Fetches results from our own API route (so caching, rate-limiting,
 * and scoring all happen server-side) then renders the client list.
 */

import { FlightResultList } from "./FlightResultList";
import { FilterSidebar } from "./FilterSidebar";
import { EmptyState } from "@/components/shared/EmptyState";
import type { SearchApiResponse } from "@/types";

interface SearchResultsProps {
  searchParams: Record<string, string | string[] | undefined>;
}

async function fetchResults(
  searchParams: Record<string, string | string[] | undefined>
): Promise<SearchApiResponse | null> {
  const params = new URLSearchParams();
  const keys = [
    "origin", "destination", "departureDate", "returnDate",
    "cabinClass", "adults", "children", "infants", "currency",
    "tripType", "directOnly",
  ];

  // Map URL search page params → API params
  const paramMap: Record<string, string> = {
    origin: "originCode",
    destination: "destinationCode",
  };

  for (const k of keys) {
    const v = searchParams[k];
    if (typeof v === "string" && v) {
      params.set(paramMap[k] ?? k, v);
    }
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const res = await fetch(`${baseUrl}/api/flights/search?${params}`, {
      next: { revalidate: 300 }, // 5-minute ISR cache
    });

    if (!res.ok) return null;
    return res.json() as Promise<SearchApiResponse>;
  } catch {
    return null;
  }
}

export async function SearchResults({ searchParams }: SearchResultsProps) {
  const data = await fetchResults(searchParams);

  if (!data) {
    return (
      <EmptyState
        title="Unable to load flights"
        description="We couldn't connect to the flight data service. Please try again."
        action={{ label: "Reload page", href: "#" }}
      />
    );
  }

  if (data.offers.length === 0) {
    return (
      <EmptyState
        title="No flights found"
        description="We couldn't find any flights for this route and date. Try different dates or a nearby airport."
      />
    );
  }

  const currency =
    typeof searchParams.currency === "string"
      ? searchParams.currency
      : data.currency;

  return (
    <div className="flex gap-8">
      <FilterSidebar offers={data.offers} currency={currency} />

      <div className="flex-1 min-w-0">
        <FlightResultList offers={data.offers} searchParams={searchParams} />
      </div>
    </div>
  );
}
