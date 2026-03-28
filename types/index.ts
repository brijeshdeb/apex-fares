/**
 * types/index.ts
 *
 * Shared application-level types.
 * Providers expose their own types via lib/providers/types.ts.
 * This file is for UI-layer and cross-cutting types.
 */

import type { NormalizedFlightOffer, NormalizedSegment, CabinClass, TripType } from "@/lib/providers/types";

// Re-export core provider types for convenience
export type { NormalizedFlightOffer, NormalizedSegment, CabinClass, TripType };

// ─────────────────────────────────────────────────────────────
// Search state (mirrors SearchFormValues + URL params)
// ─────────────────────────────────────────────────────────────

export interface SearchState {
  originCode: string;
  originLabel: string;      // "New York (JFK)"
  destinationCode: string;
  destinationLabel: string;
  departureDate: string;
  returnDate?: string;
  tripType: TripType;
  cabinClass: CabinClass;
  adults: number;
  children: number;
  infants: number;
  currency: string;
  flexibleDates: boolean;
  nearbyAirports: boolean;
  directOnly: boolean;
}

// ─────────────────────────────────────────────────────────────
// Filter + sort state (applied client-side on results)
// ─────────────────────────────────────────────────────────────

export type SortOption = "cheapest" | "fastest" | "best";

export interface FilterState {
  maxPrice: number | null;
  stops: number[];          // [] = all, [0] = direct only, [0, 1] = direct + 1 stop
  airlines: string[];       // [] = all, e.g. ["BA", "EK"]
  alliances: string[];      // [] = all, e.g. ["ONEWORLD"]
  departureTimeRange: [number, number];   // hours, e.g. [6, 23]
  arrivalTimeRange: [number, number];
  maxDuration: number | null;            // minutes
  directOnly: boolean;
  refundableOnly: boolean;
  baggageOnly: boolean;
}

export const DEFAULT_FILTER_STATE: FilterState = {
  maxPrice: null,
  stops: [],
  airlines: [],
  alliances: [],
  departureTimeRange: [0, 24],
  arrivalTimeRange: [0, 24],
  maxDuration: null,
  directOnly: false,
  refundableOnly: false,
  baggageOnly: false,
};

// ─────────────────────────────────────────────────────────────
// API response types
// ─────────────────────────────────────────────────────────────

export interface SearchApiResponse {
  offers: NormalizedFlightOffer[];
  searchId: string;
  totalResults: number;
  currency: string;
  searchedAt: string;  // ISO string (serialized from Date)
  providerName: string;
  cached: boolean;
}

export interface AirportApiResponse {
  airports: Array<{
    iataCode: string;
    name: string;
    city: string;
    country: string;
    countryCode: string;
  }>;
}

// ─────────────────────────────────────────────────────────────
// UI helper types
// ─────────────────────────────────────────────────────────────

export interface CabinOption {
  value: CabinClass;
  label: string;
  description: string;
  featured: boolean;  // highlighted in the selector
}

export const CABIN_OPTIONS: CabinOption[] = [
  {
    value: "FIRST",
    label: "First Class",
    description: "Suites and private cabins",
    featured: true,
  },
  {
    value: "BUSINESS",
    label: "Business Class",
    description: "Lie-flat beds and premium dining",
    featured: true,
  },
  {
    value: "PREMIUM_ECONOMY",
    label: "Premium Economy",
    description: "More space and priority boarding",
    featured: false,
  },
  {
    value: "ECONOMY",
    label: "Economy",
    description: "Standard seats",
    featured: false,
  },
];

export const CABIN_LABELS: Record<CabinClass, string> = {
  FIRST: "First Class",
  BUSINESS: "Business",
  PREMIUM_ECONOMY: "Prem. Economy",
  ECONOMY: "Economy",
};

// ─────────────────────────────────────────────────────────────
// Error types
// ─────────────────────────────────────────────────────────────

export interface ApiError {
  error: string;
  code?: string;
  details?: unknown;
}
