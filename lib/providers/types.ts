/**
 * lib/providers/types.ts
 *
 * The FlightProvider interface and all normalized types.
 *
 * All provider adapters (Mock, Amadeus, Duffel, etc.) must implement
 * FlightProvider and return these normalized types. The rest of the
 * app never imports provider-specific types — only these.
 */

// ─────────────────────────────────────────────────────────────
// Shared enums (mirrored from Prisma for use outside DB layer)
// ─────────────────────────────────────────────────────────────

export type CabinClass = "ECONOMY" | "PREMIUM_ECONOMY" | "BUSINESS" | "FIRST";
export type TripType = "ONE_WAY" | "ROUND_TRIP" | "MULTI_CITY";

// ─────────────────────────────────────────────────────────────
// Search Parameters (input to provider)
// ─────────────────────────────────────────────────────────────

export interface SearchParams {
  originCode: string;       // IATA airport code, e.g. "JFK"
  destinationCode: string;  // IATA airport code, e.g. "LHR"
  departureDate: string;    // ISO date string, e.g. "2025-06-15"
  returnDate?: string;      // ISO date string, required for ROUND_TRIP
  tripType: TripType;
  cabinClass: CabinClass;
  adults: number;           // 1–9
  children?: number;        // 0–8
  infants?: number;         // 0–adults
  currency?: string;        // ISO 4217, default "USD"
  directOnly?: boolean;
  flexibleDates?: boolean;
}

// Multi-city leg
export interface MultiCityLeg {
  originCode: string;
  destinationCode: string;
  departureDate: string;
}

// ─────────────────────────────────────────────────────────────
// Normalized response types (output from provider)
// ─────────────────────────────────────────────────────────────

export interface NormalizedSegment {
  segmentOrder: number;
  flightNumber: string;       // e.g. "BA117"
  airlineCode: string;        // IATA, e.g. "BA"
  airlineName: string;
  departureCode: string;      // IATA airport
  departureCity: string;
  departureCountry: string;
  arrivalCode: string;
  arrivalCity: string;
  arrivalCountry: string;
  departureTime: Date;
  arrivalTime: Date;
  duration: number;           // flight minutes (no layover)
  aircraft?: string;          // e.g. "Boeing 777-300ER"
  cabinClass: CabinClass;
  bookingClass?: string;      // fare letter e.g. "J", "C"
  layoverMinutes?: number;    // layover BEFORE this segment (null for first)
}

export interface NormalizedFlightOffer {
  id: string;                  // unique within this search result set
  providerName: string;
  providerId: string;          // provider's native offer ID
  totalPrice: number;
  currency: string;
  cabinClass: CabinClass;
  tripType: TripType;
  totalDuration: number;       // total elapsed minutes (segments + layovers)
  stops: number;               // 0 = direct
  segments: NormalizedSegment[];
  isRefundable: boolean;
  baggageIncluded: boolean;
  isSelfTransfer: boolean;     // passenger must re-check bags
  hasMixedCabin: boolean;      // not all segments in same cabin
  hasOvernightLayover: boolean;
  deepLinkUrl?: string;
  expiresAt?: Date;
  // Populated by scoring after normalization
  dealScore?: number;
  isDeal?: boolean;
}

export interface AirportSuggestion {
  iataCode: string;
  name: string;
  city: string;
  country: string;
  countryCode: string;
}

export interface FlightSearchResult {
  offers: NormalizedFlightOffer[];
  searchId: string;
  totalResults: number;
  currency: string;
  searchedAt: Date;
  providerName: string;
}

export interface PriceCalendarDay {
  date: string;           // ISO date
  lowestPrice: number;
  currency: string;
  available: boolean;
}

export interface PriceCalendarResult {
  days: PriceCalendarDay[];
  currency: string;
}

// ─────────────────────────────────────────────────────────────
// Provider Interface
// ─────────────────────────────────────────────────────────────

export interface FlightProvider {
  /** Identifier matching the FLIGHT_PROVIDER env var */
  readonly name: string;

  /**
   * Search for flight offers.
   * Must return normalized offers sorted by totalPrice ascending.
   */
  searchFlights(params: SearchParams): Promise<FlightSearchResult>;

  /**
   * Airport autocomplete — returns up to 10 suggestions.
   * Called on each keystroke (debounced on client).
   */
  getAirports(query: string, limit?: number): Promise<AirportSuggestion[]>;

  /**
   * Price calendar — cheapest fare per day for a route.
   * Phase 2 feature, stub is acceptable.
   */
  getPriceCalendar?(
    params: Omit<SearchParams, "departureDate"> & {
      month: string; // ISO month, e.g. "2025-06"
    }
  ): Promise<PriceCalendarResult>;

  /**
   * Fetch a specific offer by provider ID (for detail page).
   * Optional — some providers don't support this.
   */
  getOfferById?(
    providerId: string,
    currency?: string
  ): Promise<NormalizedFlightOffer | null>;
}
