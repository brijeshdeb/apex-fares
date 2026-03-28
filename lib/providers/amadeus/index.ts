/**
 * lib/providers/amadeus/index.ts
 *
 * Amadeus Self-Service API provider — full implementation.
 *
 * Setup:
 *   1. Register free at https://developers.amadeus.com
 *   2. Set FLIGHT_PROVIDER=amadeus in .env.local
 *   3. Set AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET
 *   4. Set AMADEUS_ENVIRONMENT=test (free) or production
 */

import { v4 as uuidv4 } from "uuid";
import type {
  FlightProvider,
  SearchParams,
  FlightSearchResult,
  NormalizedFlightOffer,
  NormalizedSegment,
  AirportSuggestion,
  CabinClass,
} from "../types";

// ─────────────────────────────────────────────────────────────
// Raw Amadeus response types
// ─────────────────────────────────────────────────────────────

interface AmadeusLocation {
  cityCode: string;
  countryCode: string;
}

interface AmadeusDictionaries {
  locations: Record<string, AmadeusLocation>;
  aircraft: Record<string, string>;
  carriers: Record<string, string>;
  currencies?: Record<string, string>;
}

interface AmadeusSegment {
  id: string;
  departure: { iataCode: string; terminal?: string; at: string };
  arrival: { iataCode: string; terminal?: string; at: string };
  carrierCode: string;
  number: string;
  aircraft?: { code: string };
  operating?: { carrierCode: string };
  duration: string; // e.g. "PT7H35M"
  numberOfStops: number;
}

interface AmadeusItinerary {
  duration: string;
  segments: AmadeusSegment[];
}

interface AmadeusFareDetail {
  segmentId: string;
  cabin: string;
  fareBasis?: string;
  class?: string;
  includedCheckedBags?: { quantity?: number; weight?: number; weightUnit?: string };
}

interface AmadeusTravelerPricing {
  travelerId: string;
  travelerType: string;
  fareDetailsBySegment: AmadeusFareDetail[];
}

interface AmadeusOffer {
  id: string;
  source?: string;
  lastTicketingDate?: string;
  lastTicketingDateTime?: string;
  numberOfBookableSeats?: number;
  itineraries: AmadeusItinerary[];
  price: {
    currency: string;
    total: string;
    base?: string;
    grandTotal?: string;
  };
  pricingOptions?: {
    fareType?: string[];
    includedCheckedBagsOnly?: boolean;
    refundableFare?: boolean;
  };
  validatingAirlineCodes?: string[];
  travelerPricings?: AmadeusTravelerPricing[];
}

interface AmadeusSearchResponse {
  data: AmadeusOffer[];
  dictionaries?: AmadeusDictionaries;
}

// ─────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────

interface AmadeusConfig {
  clientId: string;
  clientSecret: string;
  environment: "test" | "production";
}

const CABIN_MAP: Record<string, CabinClass> = {
  ECONOMY: "ECONOMY",
  PREMIUM_ECONOMY: "PREMIUM_ECONOMY",
  BUSINESS: "BUSINESS",
  FIRST: "FIRST",
};

// Well-known city names by IATA city code (fallback when Amadeus omits them)
const CITY_NAMES: Record<string, string> = {
  NYC: "New York", LON: "London", PAR: "Paris", AMS: "Amsterdam",
  DXB: "Dubai", SIN: "Singapore", HKG: "Hong Kong", BKK: "Bangkok",
  SYD: "Sydney", LAX: "Los Angeles", SFO: "San Francisco", ORD: "Chicago",
  MIA: "Miami", JNB: "Johannesburg", NBI: "Nairobi", CPT: "Cape Town",
  GRU: "São Paulo", EZE: "Buenos Aires", BOG: "Bogotá", LIM: "Lima",
  MEX: "Mexico City", YYZ: "Toronto", YVR: "Vancouver", NRT: "Tokyo",
  ICN: "Seoul", PEK: "Beijing", PVG: "Shanghai", BOM: "Mumbai",
  DEL: "New Delhi", DOH: "Doha", AUH: "Abu Dhabi", CDG: "Paris",
  FRA: "Frankfurt", MUC: "Munich", ZRH: "Zurich", VIE: "Vienna",
  BRU: "Brussels", MAD: "Madrid", BCN: "Barcelona", FCO: "Rome",
  MXP: "Milan", ATH: "Athens", IST: "Istanbul", CPH: "Copenhagen",
  ARN: "Stockholm", OSL: "Oslo", HEL: "Helsinki",
};

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States", GB: "United Kingdom", FR: "France", NL: "Netherlands",
  AE: "UAE", SG: "Singapore", HK: "Hong Kong", TH: "Thailand",
  AU: "Australia", JP: "Japan", KR: "South Korea", CN: "China",
  IN: "India", QA: "Qatar", DE: "Germany", CH: "Switzerland",
  AT: "Austria", BE: "Belgium", ES: "Spain", IT: "Italy",
  GR: "Greece", TR: "Turkey", DK: "Denmark", SE: "Sweden",
  NO: "Norway", FI: "Finland", CA: "Canada", BR: "Brazil",
  AR: "Argentina", CO: "Colombia", PE: "Peru", MX: "Mexico",
  ZA: "South Africa", KE: "Kenya",
};

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/** Parse ISO 8601 duration string like "PT7H35M" or "PT45M" to minutes */
function parseDurationMinutes(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return 0;
  return (parseInt(match[1] ?? "0", 10) * 60) + parseInt(match[2] ?? "0", 10);
}

/** Detect if any layover between two segments crosses midnight */
function detectOvernightLayover(segments: NormalizedSegment[]): boolean {
  for (let i = 1; i < segments.length; i++) {
    const prev = segments[i - 1];
    const curr = segments[i];
    if (!prev || !curr) continue;
    const arrival = prev.arrivalTime;
    const departure = curr.departureTime;
    // Overnight if arrival day differs from departure day
    if (
      arrival.getUTCFullYear() !== departure.getUTCFullYear() ||
      arrival.getUTCMonth() !== departure.getUTCMonth() ||
      arrival.getUTCDate() !== departure.getUTCDate()
    ) {
      return true;
    }
  }
  return false;
}

// ─────────────────────────────────────────────────────────────
// Provider
// ─────────────────────────────────────────────────────────────

export class AmadeusProvider implements FlightProvider {
  readonly name = "amadeus";
  private config: AmadeusConfig;
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;

  constructor(config: AmadeusConfig) {
    this.config = config;
  }

  private get baseUrl(): string {
    return this.config.environment === "production"
      ? "https://api.amadeus.com"
      : "https://test.api.amadeus.com";
  }

  // ── Token management ──────────────────────────────────────

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken;
    }

    const response = await fetch(`${this.baseUrl}/v1/security/oauth2/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
      }),
    });

    if (!response.ok) {
      throw new Error(`Amadeus auth failed: ${response.status} ${await response.text()}`);
    }

    const data = (await response.json()) as { access_token: string; expires_in: number };
    this.accessToken = data.access_token;
    // Subtract 60s buffer so we refresh before actual expiry
    this.tokenExpiry = new Date(Date.now() + (data.expires_in - 60) * 1000);
    return this.accessToken;
  }

  // ── Flight search ─────────────────────────────────────────

  async searchFlights(params: SearchParams): Promise<FlightSearchResult> {
    const token = await this.getAccessToken();

    const query = new URLSearchParams({
      originLocationCode: params.originCode,
      destinationLocationCode: params.destinationCode,
      departureDate: params.departureDate,
      adults: String(params.adults),
      travelClass: params.cabinClass,
      currencyCode: params.currency ?? "USD",
      max: "20",
    });

    if (params.returnDate) query.set("returnDate", params.returnDate);
    if (params.children) query.set("children", String(params.children));
    if (params.infants) query.set("infants", String(params.infants));
    if (params.directOnly) query.set("nonStop", "true");

    const response = await fetch(
      `${this.baseUrl}/v2/shopping/flight-offers?${query.toString()}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        next: { revalidate: 0 },
      }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Amadeus search failed: ${response.status} ${errorBody}`);
    }

    const body = (await response.json()) as AmadeusSearchResponse;
    const offers = this.normalizeOffers(body.data ?? [], body.dictionaries, params);

    return {
      offers,
      searchId: `amadeus-${Date.now()}`,
      totalResults: offers.length,
      currency: params.currency ?? "USD",
      searchedAt: new Date(),
      providerName: "amadeus",
    };
  }

  // ── Airport search ────────────────────────────────────────

  async getAirports(query: string): Promise<AirportSuggestion[]> {
    if (query.length < 2) return [];
    const token = await this.getAccessToken();

    const response = await fetch(
      `${this.baseUrl}/v1/reference-data/locations?keyword=${encodeURIComponent(query)}&subType=AIRPORT,CITY&page[limit]=8`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    if (!response.ok) return [];

    const data = (await response.json()) as {
      data?: Array<{
        iataCode: string;
        name: string;
        address: { cityName: string; countryName: string; countryCode: string };
      }>;
    };

    return (data.data ?? []).map((item) => ({
      iataCode: item.iataCode,
      name: item.name,
      city: item.address?.cityName ?? "",
      country: item.address?.countryName ?? "",
      countryCode: item.address?.countryCode ?? "",
    }));
  }

  // ── Normalization ─────────────────────────────────────────

  private normalizeOffers(
    rawOffers: AmadeusOffer[],
    dictionaries: AmadeusDictionaries | undefined,
    params: SearchParams
  ): NormalizedFlightOffer[] {
    const carriers = dictionaries?.carriers ?? {};
    const locations = dictionaries?.locations ?? {};
    const aircraft = dictionaries?.aircraft ?? {};

    return rawOffers
      .map((offer): NormalizedFlightOffer | null => {
        try {
          // Build a segment-id → fare detail lookup from the first adult traveler
          const fareBySegId: Record<string, AmadeusFareDetail> = {};
          const firstAdult = offer.travelerPricings?.find(
            (t) => t.travelerType === "ADULT"
          );
          for (const fd of firstAdult?.fareDetailsBySegment ?? []) {
            fareBySegId[fd.segmentId] = fd;
          }

          // Flatten all segments across itineraries into ordered NormalizedSegments
          const segments: NormalizedSegment[] = [];
          let segOrder = 0;

          for (const itinerary of offer.itineraries) {
            let prevArrival: Date | null = null;

            for (const seg of itinerary.segments) {
              const fare = fareBySegId[seg.id];
              const departureTime = new Date(seg.departure.at);
              const arrivalTime = new Date(seg.arrival.at);
              const durationMins = parseDurationMinutes(seg.duration);

              // Layover before this segment (only if not the first segment in itinerary)
              let layoverMinutes: number | undefined;
              if (prevArrival) {
                layoverMinutes = Math.round(
                  (departureTime.getTime() - prevArrival.getTime()) / 60000
                );
              }
              prevArrival = arrivalTime;

              const depLoc = locations[seg.departure.iataCode];
              const arrLoc = locations[seg.arrival.iataCode];

              segments.push({
                segmentOrder: segOrder++,
                flightNumber: `${seg.carrierCode}${seg.number}`,
                airlineCode: seg.carrierCode,
                airlineName: carriers[seg.carrierCode] ?? seg.carrierCode,
                departureCode: seg.departure.iataCode,
                departureCity:
                  CITY_NAMES[depLoc?.cityCode ?? seg.departure.iataCode] ??
                  depLoc?.cityCode ??
                  seg.departure.iataCode,
                departureCountry:
                  COUNTRY_NAMES[depLoc?.countryCode ?? ""] ??
                  depLoc?.countryCode ??
                  "",
                arrivalCode: seg.arrival.iataCode,
                arrivalCity:
                  CITY_NAMES[arrLoc?.cityCode ?? seg.arrival.iataCode] ??
                  arrLoc?.cityCode ??
                  seg.arrival.iataCode,
                arrivalCountry:
                  COUNTRY_NAMES[arrLoc?.countryCode ?? ""] ??
                  arrLoc?.countryCode ??
                  "",
                departureTime,
                arrivalTime,
                duration: durationMins,
                aircraft: aircraft[seg.aircraft?.code ?? ""] ?? seg.aircraft?.code,
                cabinClass: CABIN_MAP[fare?.cabin ?? params.cabinClass] ?? params.cabinClass,
                bookingClass: fare?.class,
                layoverMinutes,
              });
            }
          }

          if (segments.length === 0) return null;

          // Total elapsed minutes = sum of all segment durations + all layovers
          const totalDuration = segments.reduce((acc, s) => {
            return acc + s.duration + (s.layoverMinutes ?? 0);
          }, 0);

          const stops = segments.length - 1;

          // Cabin consistency check
          const cabins = new Set(segments.map((s) => s.cabinClass));
          const hasMixedCabin = cabins.size > 1;
          const primaryCabin: CabinClass =
            hasMixedCabin ? params.cabinClass : (segments[0]?.cabinClass ?? params.cabinClass);

          // Baggage: if any segment has 0 bags explicitly set, mark false
          const baggageIncluded =
            offer.pricingOptions?.includedCheckedBagsOnly === true ||
            (firstAdult?.fareDetailsBySegment ?? []).some(
              (fd) => (fd.includedCheckedBags?.quantity ?? 0) > 0
            );

          const isRefundable =
            offer.pricingOptions?.refundableFare === true ||
            (offer.pricingOptions?.fareType ?? []).includes("NEGOTIATED");

          const hasOvernightLayover = detectOvernightLayover(segments);

          // Expiry: use lastTicketingDateTime or lastTicketingDate
          let expiresAt: Date | undefined;
          const expStr = offer.lastTicketingDateTime ?? offer.lastTicketingDate;
          if (expStr) expiresAt = new Date(expStr);

          return {
            id: uuidv4(),
            providerName: "amadeus",
            providerId: offer.id,
            totalPrice: parseFloat(offer.price.grandTotal ?? offer.price.total),
            currency: offer.price.currency,
            cabinClass: primaryCabin,
            tripType: params.tripType,
            totalDuration,
            stops,
            segments,
            isRefundable,
            baggageIncluded,
            isSelfTransfer: false, // Amadeus GDS results are always airline-protected transfers
            hasMixedCabin,
            hasOvernightLayover,
            expiresAt,
          };
        } catch (err) {
          console.error("[AmadeusProvider] Failed to normalize offer:", err);
          return null;
        }
      })
      .filter((o): o is NormalizedFlightOffer => o !== null)
      .sort((a, b) => a.totalPrice - b.totalPrice);
  }
}
