/**
 * lib/providers/mock/index.ts
 *
 * Mock flight provider — generates realistic Business/First class fare data
 * without requiring any external API keys. Used as the default for local dev.
 *
 * Features:
 *  - Seeded random (stable for same input params)
 *  - Realistic pricing based on route distance/region
 *  - Mix of direct and connecting flights
 *  - Deals flagged at ~20% below route median
 *  - Airport autocomplete from bundled dataset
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
// Static reference data
// ─────────────────────────────────────────────────────────────

const AIRLINES: Record<string, { name: string; alliance: string | null }> = {
  BA: { name: "British Airways", alliance: "ONEWORLD" },
  AA: { name: "American Airlines", alliance: "ONEWORLD" },
  QR: { name: "Qatar Airways", alliance: "ONEWORLD" },
  CX: { name: "Cathay Pacific", alliance: "ONEWORLD" },
  QF: { name: "Qantas", alliance: "ONEWORLD" },
  UA: { name: "United Airlines", alliance: "STAR_ALLIANCE" },
  LH: { name: "Lufthansa", alliance: "STAR_ALLIANCE" },
  SQ: { name: "Singapore Airlines", alliance: "STAR_ALLIANCE" },
  NH: { name: "ANA", alliance: "STAR_ALLIANCE" },
  AC: { name: "Air Canada", alliance: "STAR_ALLIANCE" },
  DL: { name: "Delta Air Lines", alliance: "SKYTEAM" },
  AF: { name: "Air France", alliance: "SKYTEAM" },
  KL: { name: "KLM", alliance: "SKYTEAM" },
  KE: { name: "Korean Air", alliance: "SKYTEAM" },
  EK: { name: "Emirates", alliance: null },
  EY: { name: "Etihad Airways", alliance: null },
  VS: { name: "Virgin Atlantic", alliance: null },
};

const AIRCRAFT = [
  "Boeing 777-300ER",
  "Boeing 787-9 Dreamliner",
  "Airbus A380-800",
  "Airbus A350-900",
  "Airbus A350-1000",
  "Boeing 777X",
  "Boeing 787-10",
];

const AIRPORTS: Record<
  string,
  { name: string; city: string; country: string; countryCode: string }
> = {
  JFK: { name: "John F. Kennedy International", city: "New York", country: "United States", countryCode: "US" },
  LAX: { name: "Los Angeles International", city: "Los Angeles", country: "United States", countryCode: "US" },
  ORD: { name: "O'Hare International", city: "Chicago", country: "United States", countryCode: "US" },
  MIA: { name: "Miami International", city: "Miami", country: "United States", countryCode: "US" },
  SFO: { name: "San Francisco International", city: "San Francisco", country: "United States", countryCode: "US" },
  BOS: { name: "Logan International", city: "Boston", country: "United States", countryCode: "US" },
  SEA: { name: "Seattle-Tacoma International", city: "Seattle", country: "United States", countryCode: "US" },
  YYZ: { name: "Toronto Pearson International", city: "Toronto", country: "Canada", countryCode: "CA" },
  LHR: { name: "Heathrow Airport", city: "London", country: "United Kingdom", countryCode: "GB" },
  LGW: { name: "Gatwick Airport", city: "London", country: "United Kingdom", countryCode: "GB" },
  CDG: { name: "Charles de Gaulle Airport", city: "Paris", country: "France", countryCode: "FR" },
  FRA: { name: "Frankfurt Airport", city: "Frankfurt", country: "Germany", countryCode: "DE" },
  AMS: { name: "Amsterdam Schiphol", city: "Amsterdam", country: "Netherlands", countryCode: "NL" },
  MAD: { name: "Adolfo Suárez Madrid–Barajas", city: "Madrid", country: "Spain", countryCode: "ES" },
  DXB: { name: "Dubai International", city: "Dubai", country: "United Arab Emirates", countryCode: "AE" },
  DOH: { name: "Hamad International", city: "Doha", country: "Qatar", countryCode: "QA" },
  AUH: { name: "Abu Dhabi International", city: "Abu Dhabi", country: "United Arab Emirates", countryCode: "AE" },
  SIN: { name: "Singapore Changi", city: "Singapore", country: "Singapore", countryCode: "SG" },
  HKG: { name: "Hong Kong International", city: "Hong Kong", country: "Hong Kong", countryCode: "HK" },
  NRT: { name: "Narita International", city: "Tokyo", country: "Japan", countryCode: "JP" },
  HND: { name: "Tokyo Haneda", city: "Tokyo", country: "Japan", countryCode: "JP" },
  ICN: { name: "Incheon International", city: "Seoul", country: "South Korea", countryCode: "KR" },
  BKK: { name: "Suvarnabhumi Airport", city: "Bangkok", country: "Thailand", countryCode: "TH" },
  SYD: { name: "Sydney Kingsford Smith", city: "Sydney", country: "Australia", countryCode: "AU" },
  DEL: { name: "Indira Gandhi International", city: "New Delhi", country: "India", countryCode: "IN" },
  BOM: { name: "Chhatrapati Shivaji Maharaj International", city: "Mumbai", country: "India", countryCode: "IN" },
};

// Good connecting hub options per region
const HUBS: Record<string, string[]> = {
  US: ["JFK", "LAX", "ORD", "MIA", "SFO"],
  EU: ["LHR", "CDG", "FRA", "AMS"],
  ME: ["DXB", "DOH", "AUH"],
  AS: ["SIN", "HKG", "NRT", "ICN", "BKK"],
};

// Airlines that typically fly specific routes (for realism)
const ROUTE_AIRLINES: Record<string, string[]> = {
  "JFK-LHR": ["BA", "AA", "VS"],
  "JFK-CDG": ["AF", "AA", "DL"],
  "JFK-FRA": ["LH", "UA"],
  "LAX-NRT": ["UA", "AA", "NH", "JL"],
  "LAX-SYD": ["UA", "QF", "AA"],
  "JFK-DXB": ["EK"],
  "JFK-SIN": ["SQ", "UA"],
  "LHR-SIN": ["SQ", "BA"],
  "LHR-DXB": ["EK", "BA"],
  "LHR-HKG": ["CX", "BA"],
  "CDG-DXB": ["EK", "AF"],
  default: ["BA", "AA", "LH", "EK", "SQ", "QR", "UA", "DL"],
};

// ─────────────────────────────────────────────────────────────
// Pricing model (base prices in USD per direction, Business class)
// ─────────────────────────────────────────────────────────────

function getBasePrice(origin: string, dest: string, cabin: CabinClass): number {
  const regionOf = (code: string): string => {
    if (["JFK", "LAX", "ORD", "MIA", "SFO", "BOS", "SEA", "YYZ"].includes(code)) return "US";
    if (["LHR", "LGW", "CDG", "FRA", "AMS", "MAD"].includes(code)) return "EU";
    if (["DXB", "DOH", "AUH"].includes(code)) return "ME";
    if (["SIN", "HKG", "NRT", "HND", "ICN", "BKK", "KUL"].includes(code)) return "AS";
    if (["SYD", "MEL"].includes(code)) return "AU";
    if (["DEL", "BOM"].includes(code)) return "IN";
    return "OTHER";
  };

  const r1 = regionOf(origin);
  const r2 = regionOf(dest);
  const pair = [r1, r2].sort().join("-");

  // Business class base prices (one-way, USD)
  const basePrices: Record<string, number> = {
    "AS-AS": 1800,
    "EU-EU": 1200,
    "US-US": 900,
    "EU-ME": 2200,
    "AS-EU": 3200,
    "EU-US": 2800,
    "AS-US": 3600,
    "AU-US": 4200,
    "AS-AU": 2800,
    "AU-EU": 3800,
    "IN-US": 3200,
    "IN-EU": 2400,
    "ME-US": 3000,
    "AS-ME": 2000,
    DEFAULT: 2500,
  };

  let base = basePrices[pair] ?? basePrices["DEFAULT"] ?? 2500;

  // First class is 1.7–2.5x business
  if (cabin === "FIRST") {
    base *= 1.9;
  }

  return base;
}

// ─────────────────────────────────────────────────────────────
// Seeded pseudo-random number generator
// (deterministic per origin+dest+date so search results are stable)
// ─────────────────────────────────────────────────────────────

function seededRand(seed: string): () => number {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) {
    h = ((h << 5) + h) ^ (seed.charCodeAt(i) ?? 0);
    h = h >>> 0; // keep unsigned 32-bit
  }
  return () => {
    h ^= h << 13;
    h ^= h >> 17;
    h ^= h << 5;
    h = h >>> 0;
    return h / 0xffffffff;
  };
}

// ─────────────────────────────────────────────────────────────
// Flight time estimation (minutes)
// ─────────────────────────────────────────────────────────────

function estimateFlightDuration(origin: string, dest: string, rand: () => number): number {
  // Very rough durations based on route patterns
  const longHaul = new Set([
    "JFK-LHR", "JFK-CDG", "JFK-FRA", "JFK-AMS",
    "LAX-NRT", "LAX-HND", "LAX-ICN", "LAX-SIN",
    "LAX-SYD", "LAX-MEL", "JFK-DXB", "JFK-SIN",
    "LHR-SIN", "LHR-HKG", "LHR-NRT", "LHR-DXB",
    "CDG-SIN", "FRA-NRT", "FRA-SIN",
  ]);

  const routeKey = `${origin}-${dest}`;
  const reverseKey = `${dest}-${origin}`;

  if (longHaul.has(routeKey) || longHaul.has(reverseKey)) {
    return 480 + Math.floor(rand() * 120); // 8–10h
  }

  return 300 + Math.floor(rand() * 180); // 5–8h
}

// ─────────────────────────────────────────────────────────────
// Build a single flight offer
// ─────────────────────────────────────────────────────────────

function buildOffer(
  params: SearchParams,
  rand: () => number,
  index: number,
  nonstop: boolean
): NormalizedFlightOffer {
  const { originCode, destinationCode, cabinClass, departureDate, currency = "USD" } = params;

  // Vary price ±35% from base
  const basePrice = getBasePrice(originCode, destinationCode, cabinClass);
  const variation = 0.65 + rand() * 0.7; // 0.65 – 1.35 multiplier
  const totalPrice = Math.round(basePrice * variation);

  // Pick airline
  const routeKey = `${originCode}-${destinationCode}`;
  const airlineCodes =
    ROUTE_AIRLINES[routeKey] ??
    ROUTE_AIRLINES[`${destinationCode}-${originCode}`] ??
    ROUTE_AIRLINES["default"] ??
    ["BA"];
  const airlineCode = airlineCodes[Math.floor(rand() * airlineCodes.length)] ?? "BA";
  const airline = AIRLINES[airlineCode] ?? { name: "Unknown Airline", alliance: null };

  const originAirport = AIRPORTS[originCode] ?? { name: originCode, city: originCode, country: "Unknown", countryCode: "XX" };
  const destAirport = AIRPORTS[destinationCode] ?? { name: destinationCode, city: destinationCode, country: "Unknown", countryCode: "XX" };

  // Departure time
  const depDate = new Date(`${departureDate}T${String(6 + Math.floor(rand() * 16)).padStart(2, "0")}:${rand() > 0.5 ? "00" : "30"}:00Z`);

  const aircraft = AIRCRAFT[Math.floor(rand() * AIRCRAFT.length)] ?? "Boeing 777-300ER";
  const flightNum = `${airlineCode}${100 + Math.floor(rand() * 900)}`;

  let segments: NormalizedSegment[];
  let totalDuration: number;
  let stops: number;
  let isSelfTransfer = false;
  let hasMixedCabin = false;
  let hasOvernightLayover = false;

  if (nonstop) {
    // Direct flight
    const duration = estimateFlightDuration(originCode, destinationCode, rand);
    const arrDate = new Date(depDate.getTime() + duration * 60000);

    segments = [
      {
        segmentOrder: 0,
        flightNumber: flightNum,
        airlineCode,
        airlineName: airline.name,
        departureCode: originCode,
        departureCity: originAirport.city,
        departureCountry: originAirport.country,
        arrivalCode: destinationCode,
        arrivalCity: destAirport.city,
        arrivalCountry: destAirport.country,
        departureTime: depDate,
        arrivalTime: arrDate,
        duration,
        aircraft,
        cabinClass,
        bookingClass: cabinClass === "FIRST" ? "F" : "J",
        layoverMinutes: undefined,
      },
    ];

    totalDuration = duration;
    stops = 0;
  } else {
    // One connecting flight — pick a hub
    const regionHubs = [
      ...(HUBS["EU"] ?? []),
      ...(HUBS["ME"] ?? []),
      ...(HUBS["AS"] ?? []),
    ].filter((h) => h !== originCode && h !== destinationCode);

    const hub = regionHubs[Math.floor(rand() * regionHubs.length)] ?? "LHR";
    const hubAirport = AIRPORTS[hub] ?? { name: hub, city: hub, country: "Unknown", countryCode: "XX" };

    const leg1Duration = 240 + Math.floor(rand() * 180);
    const layoverMins = 90 + Math.floor(rand() * 180);
    const leg2Duration = 240 + Math.floor(rand() * 180);

    const arr1Date = new Date(depDate.getTime() + leg1Duration * 60000);
    const dep2Date = new Date(arr1Date.getTime() + layoverMins * 60000);
    const arr2Date = new Date(dep2Date.getTime() + leg2Duration * 60000);

    const flightNum2 = `${airlineCode}${100 + Math.floor(rand() * 900)}`;

    // Occasionally show mixed cabin (operated by codeshare)
    hasMixedCabin = rand() < 0.15;
    const seg2Cabin: CabinClass = hasMixedCabin
      ? cabinClass === "FIRST" ? "BUSINESS" : "PREMIUM_ECONOMY"
      : cabinClass;

    // Overnight layover if it spans midnight
    hasOvernightLayover =
      arr1Date.getUTCHours() > 20 || dep2Date.getUTCHours() < 8;

    segments = [
      {
        segmentOrder: 0,
        flightNumber: flightNum,
        airlineCode,
        airlineName: airline.name,
        departureCode: originCode,
        departureCity: originAirport.city,
        departureCountry: originAirport.country,
        arrivalCode: hub,
        arrivalCity: hubAirport.city,
        arrivalCountry: hubAirport.country,
        departureTime: depDate,
        arrivalTime: arr1Date,
        duration: leg1Duration,
        aircraft,
        cabinClass,
        bookingClass: cabinClass === "FIRST" ? "F" : "J",
        layoverMinutes: undefined,
      },
      {
        segmentOrder: 1,
        flightNumber: flightNum2,
        airlineCode,
        airlineName: airline.name,
        departureCode: hub,
        departureCity: hubAirport.city,
        departureCountry: hubAirport.country,
        arrivalCode: destinationCode,
        arrivalCity: destAirport.city,
        arrivalCountry: destAirport.country,
        departureTime: dep2Date,
        arrivalTime: arr2Date,
        duration: leg2Duration,
        aircraft: AIRCRAFT[Math.floor(rand() * AIRCRAFT.length)] ?? "Airbus A350-900",
        cabinClass: seg2Cabin,
        bookingClass: seg2Cabin === "FIRST" ? "F" : seg2Cabin === "BUSINESS" ? "J" : "W",
        layoverMinutes: layoverMins,
      },
    ];

    totalDuration = leg1Duration + layoverMins + leg2Duration;
    stops = 1;
    isSelfTransfer = rand() < 0.1; // 10% chance of self-transfer
  }

  const isRefundable = rand() < 0.3;
  const baggageIncluded = cabinClass === "FIRST" || cabinClass === "BUSINESS" || rand() < 0.4;

  // Add a return leg if round-trip
  if (params.tripType === "ROUND_TRIP" && params.returnDate) {
    const returnBase = getBasePrice(destinationCode, originCode, cabinClass);
    const returnVariation = 0.65 + rand() * 0.7;
    const returnPrice = Math.round(returnBase * returnVariation);
    // For simplicity in mock mode, total price is outbound + return
    return {
      id: uuidv4(),
      providerName: "mock",
      providerId: `mock-${index}-${originCode}-${destinationCode}`,
      totalPrice: totalPrice + returnPrice,
      currency,
      cabinClass,
      tripType: params.tripType,
      totalDuration,
      stops,
      segments,
      isRefundable,
      baggageIncluded,
      isSelfTransfer,
      hasMixedCabin,
      hasOvernightLayover,
      deepLinkUrl: `https://example.com/book?ref=apex&offer=${index}`,
    };
  }

  return {
    id: uuidv4(),
    providerName: "mock",
    providerId: `mock-${index}-${originCode}-${destinationCode}`,
    totalPrice,
    currency,
    cabinClass,
    tripType: params.tripType,
    totalDuration,
    stops,
    segments,
    isRefundable,
    baggageIncluded,
    isSelfTransfer,
    hasMixedCabin,
    hasOvernightLayover,
    deepLinkUrl: `https://example.com/book?ref=apex&offer=${index}`,
  };
}

// ─────────────────────────────────────────────────────────────
// Mock Provider implementation
// ─────────────────────────────────────────────────────────────

export class MockProvider implements FlightProvider {
  readonly name = "mock";

  async searchFlights(params: SearchParams): Promise<FlightSearchResult> {
    // Simulate network latency
    await new Promise((r) => setTimeout(r, 300 + Math.random() * 400));

    const seed = `${params.originCode}-${params.destinationCode}-${params.departureDate}-${params.cabinClass}`;
    const rand = seededRand(seed);

    const offers: NormalizedFlightOffer[] = [];

    // Generate 3–5 direct + 4–7 connecting
    const directCount = 2 + Math.floor(rand() * 3);    // 2–4
    const connectCount = 4 + Math.floor(rand() * 4);   // 4–7

    for (let i = 0; i < directCount; i++) {
      offers.push(buildOffer(params, seededRand(`${seed}-direct-${i}`), i, true));
    }
    for (let i = 0; i < connectCount; i++) {
      offers.push(buildOffer(params, seededRand(`${seed}-connect-${i}`), directCount + i, false));
    }

    // Sort by price ascending
    offers.sort((a, b) => a.totalPrice - b.totalPrice);

    return {
      offers,
      searchId: `mock-search-${Date.now()}`,
      totalResults: offers.length,
      currency: params.currency ?? "USD",
      searchedAt: new Date(),
      providerName: "mock",
    };
  }

  async getAirports(query: string): Promise<
    Array<{
      iataCode: string;
      name: string;
      city: string;
      country: string;
      countryCode: string;
    }>
  > {
    const q = query.toLowerCase().trim();
    if (q.length < 2) return [];

    return Object.entries(AIRPORTS)
      .filter(
        ([code, info]) =>
          code.toLowerCase().includes(q) ||
          info.city.toLowerCase().includes(q) ||
          info.name.toLowerCase().includes(q) ||
          info.country.toLowerCase().includes(q)
      )
      .slice(0, 8)
      .map(([code, info]) => ({
        iataCode: code,
        name: info.name,
        city: info.city,
        country: info.country,
        countryCode: info.countryCode,
      }));
  }
}
