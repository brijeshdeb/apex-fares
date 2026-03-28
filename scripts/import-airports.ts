/**
 * scripts/import-airports.ts
 *
 * Downloads the full OurAirports dataset (public domain / CC0) and upserts
 * every airport that has:
 *   - a valid 3-letter IATA code
 *   - scheduled commercial service
 *   - type: large_airport | medium_airport | small_airport
 *
 * Uses tz-lookup to resolve an IANA timezone from lat/lng so we never have
 * to maintain a country→timezone mapping by hand.
 *
 * Run:
 *   npm run db:import-airports
 *
 * Source:
 *   https://ourairports.com/data/  (CC0 public domain)
 */

import { PrismaClient } from "@prisma/client";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tzlookup = require("tz-lookup") as (lat: number, lng: number) => string;

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

const AIRPORTS_CSV_URL =
  "https://davidmegginson.github.io/ourairports-data/airports.csv";

const COUNTRIES_CSV_URL =
  "https://davidmegginson.github.io/ourairports-data/countries.csv";

/** Airport types to include */
const ALLOWED_TYPES = new Set([
  "large_airport",
  "medium_airport",
  "small_airport",
]);

/**
 * Airports we always want regardless of type / scheduled_service flag
 * (a handful of important hubs have stale flags in the dataset).
 */
const FORCE_INCLUDE = new Set([
  "LHR","CDG","FRA","AMS","JFK","LAX","DXB","SIN","HKG","NRT",
  "ICN","SYD","ORD","ATL","SFO","MIA","DOH","AUH","EWR","YYZ",
  "DFW","BOS","SEA","LGW","MEL","DEL","BOM","GRU","EZE","JNB",
]);

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface RawAirport extends Record<string, string> {
  id: string;
  ident: string;            // ICAO code
  type: string;
  name: string;
  latitude_deg: string;
  longitude_deg: string;
  elevation_ft: string;
  continent: string;
  iso_country: string;      // 2-letter ISO e.g. "US"
  iso_region: string;       // e.g. "US-CA"
  municipality: string;
  scheduled_service: string; // "yes" | "no"
  gps_code: string;
  iata_code: string;
  local_code: string;
  home_link: string;
  wikipedia_link: string;
  keywords: string;
}

interface RawCountry extends Record<string, string> {
  code: string;   // 2-letter ISO
  name: string;
  continent: string;
  wikipedia_link: string;
  keywords: string;
}

// ─────────────────────────────────────────────────────────────
// CSV helpers
// ─────────────────────────────────────────────────────────────

/** Minimal RFC-4180 CSV parser — handles quoted fields with embedded commas/newlines. */
function parseCsv<T extends Record<string, string>>(raw: string): T[] {
  const rows: T[] = [];
  let headers: string[] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let firstRow = true;

  const flush = () => {
    row.push(field.trim());
    field = "";
  };

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        // Escaped quote inside quoted field
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        flush();
      } else if (ch === "\r" || ch === "\n") {
        // Skip bare \r, handle \r\n as single newline
        if (ch === "\r" && next === "\n") i++;
        flush();
        if (row.some(v => v !== "")) {
          if (firstRow) {
            headers = row;
            firstRow = false;
          } else {
            const obj: Record<string, string> = {};
            headers.forEach((h, idx) => (obj[h] = row[idx] ?? ""));
            rows.push(obj as T);
          }
        }
        row = [];
      } else {
        field += ch;
      }
    }
  }

  // Handle last row without trailing newline
  flush();
  if (row.some(v => v !== "") && !firstRow) {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => (obj[h] = row[idx] ?? ""));
    rows.push(obj as T);
  }

  return rows;
}

// ─────────────────────────────────────────────────────────────
// Fetch helpers
// ─────────────────────────────────────────────────────────────

async function fetchText(url: string): Promise<string> {
  console.log(`  ↓ Fetching ${url}`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.text();
}

// ─────────────────────────────────────────────────────────────
// Search rank
// ─────────────────────────────────────────────────────────────

function searchRank(type: string, iata: string): number {
  if (FORCE_INCLUDE.has(iata)) return 100;
  if (type === "large_airport")  return 70;
  if (type === "medium_airport") return 40;
  return 10;
}

// ─────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────

async function main() {
  console.log("\n🌍  OurAirports full import\n");

  // 1. Fetch country names so we can resolve "US" → "United States"
  const countriesRaw = await fetchText(COUNTRIES_CSV_URL);
  const countriesData = parseCsv<RawCountry>(countriesRaw);
  const countryMap = new Map<string, string>();
  for (const c of countriesData) {
    if (c.code) countryMap.set(c.code.toUpperCase(), c.name);
  }
  console.log(`  ✓ ${countryMap.size} countries loaded\n`);

  // 2. Fetch airports
  const airportsRaw = await fetchText(AIRPORTS_CSV_URL);
  const all = parseCsv<RawAirport>(airportsRaw);
  console.log(`  ✓ ${all.length} total rows in dataset`);

  // 3. Filter
  const candidates = all.filter(a => {
    const iata = a.iata_code?.trim().toUpperCase();
    if (!iata || iata.length !== 3) return false;
    if (FORCE_INCLUDE.has(iata)) return true;
    if (a.scheduled_service !== "yes") return false;
    if (!ALLOWED_TYPES.has(a.type)) return false;
    return true;
  });
  console.log(`  ✓ ${candidates.length} airports pass filter (IATA + scheduled)\n`);

  // 4. Upsert
  console.log("🔄  Upserting airports — this takes ~30 seconds on first run...\n");
  let seeded = 0;
  let skipped = 0;

  for (const a of candidates) {
    const iata = a.iata_code.trim().toUpperCase();
    const lat  = parseFloat(a.latitude_deg);
    const lng  = parseFloat(a.longitude_deg);

    if (isNaN(lat) || isNaN(lng)) { skipped++; continue; }

    // Resolve IANA timezone from coordinates (tz-lookup handles edge cases)
    let timezone = "UTC";
    try {
      timezone = tzlookup(lat, lng) ?? "UTC";
    } catch {
      // tz-lookup throws for coords over ocean with no nearby zone — fall back to UTC
    }

    const countryCode = a.iso_country?.trim().toUpperCase().slice(0, 2) ?? "XX";
    const countryName = countryMap.get(countryCode) ?? countryCode;
    const city        = a.municipality?.trim() || a.name;
    const icao        = a.ident?.trim() || null;

    try {
      await prisma.airport.upsert({
        where: { iataCode: iata },
        update: {
          icaoCode:    icao,
          name:        a.name,
          city,
          country:     countryName,
          countryCode,
          timezone,
          latitude:    lat,
          longitude:   lng,
          isActive:    true,
          searchRank:  searchRank(a.type, iata),
        },
        create: {
          iataCode:    iata,
          icaoCode:    icao,
          name:        a.name,
          city,
          country:     countryName,
          countryCode,
          timezone,
          latitude:    lat,
          longitude:   lng,
          isActive:    true,
          searchRank:  searchRank(a.type, iata),
        },
      });
      seeded++;
      if (seeded % 250 === 0) {
        process.stdout.write(`  ${seeded} / ${candidates.length}\r`);
      }
    } catch (err) {
      skipped++;
      // Log only first few errors to avoid noise
      if (skipped <= 5) {
        console.warn(`  ⚠  Skipped ${iata}: ${(err as Error).message}`);
      }
    }
  }

  console.log(`\n✅  Done!`);
  console.log(`   ${seeded} airports seeded`);
  console.log(`   ${skipped} skipped (bad coords or DB error)`);
}

main()
  .catch(err => {
    console.error("\n❌  Import failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
