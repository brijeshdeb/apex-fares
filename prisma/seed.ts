/**
 * prisma/seed.ts
 *
 * Seeds the database with:
 *  - Major world airports
 *  - Airlines
 *  - Subscription plans
 *
 * Run: npm run db:seed
 */

import { PrismaClient, CabinClass } from "@prisma/client";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────────────────────
// Airport seed data
// ─────────────────────────────────────────────────────────────

const airports = [
  // North America
  { iataCode: "JFK", name: "John F. Kennedy International Airport", city: "New York", cityCode: "NYC", country: "United States", countryCode: "US", timezone: "America/New_York", latitude: 40.6413, longitude: -73.7781, searchRank: 100 },
  { iataCode: "LGA", name: "LaGuardia Airport", city: "New York", cityCode: "NYC", country: "United States", countryCode: "US", timezone: "America/New_York", latitude: 40.7769, longitude: -73.8740, searchRank: 80 },
  { iataCode: "EWR", name: "Newark Liberty International Airport", city: "Newark", cityCode: "NYC", country: "United States", countryCode: "US", timezone: "America/New_York", latitude: 40.6895, longitude: -74.1745, searchRank: 75 },
  { iataCode: "LAX", name: "Los Angeles International Airport", city: "Los Angeles", cityCode: "LAX", country: "United States", countryCode: "US", timezone: "America/Los_Angeles", latitude: 33.9425, longitude: -118.4081, searchRank: 100 },
  { iataCode: "SFO", name: "San Francisco International Airport", city: "San Francisco", cityCode: "SFO", country: "United States", countryCode: "US", timezone: "America/Los_Angeles", latitude: 37.6213, longitude: -122.379, searchRank: 95 },
  { iataCode: "ORD", name: "O'Hare International Airport", city: "Chicago", cityCode: "CHI", country: "United States", countryCode: "US", timezone: "America/Chicago", latitude: 41.9742, longitude: -87.9073, searchRank: 90 },
  { iataCode: "MIA", name: "Miami International Airport", city: "Miami", cityCode: "MIA", country: "United States", countryCode: "US", timezone: "America/New_York", latitude: 25.7959, longitude: -80.2870, searchRank: 85 },
  { iataCode: "BOS", name: "Logan International Airport", city: "Boston", cityCode: "BOS", country: "United States", countryCode: "US", timezone: "America/New_York", latitude: 42.3656, longitude: -71.0096, searchRank: 80 },
  { iataCode: "SEA", name: "Seattle-Tacoma International Airport", city: "Seattle", cityCode: "SEA", country: "United States", countryCode: "US", timezone: "America/Los_Angeles", latitude: 47.4502, longitude: -122.3088, searchRank: 75 },
  { iataCode: "YYZ", name: "Toronto Pearson International Airport", city: "Toronto", cityCode: "YTO", country: "Canada", countryCode: "CA", timezone: "America/Toronto", latitude: 43.6777, longitude: -79.6248, searchRank: 90 },

  // Europe
  { iataCode: "LHR", name: "Heathrow Airport", city: "London", cityCode: "LON", country: "United Kingdom", countryCode: "GB", timezone: "Europe/London", latitude: 51.4700, longitude: -0.4543, searchRank: 100 },
  { iataCode: "LGW", name: "Gatwick Airport", city: "London", cityCode: "LON", country: "United Kingdom", countryCode: "GB", timezone: "Europe/London", latitude: 51.1537, longitude: -0.1821, searchRank: 75 },
  { iataCode: "CDG", name: "Charles de Gaulle Airport", city: "Paris", cityCode: "PAR", country: "France", countryCode: "FR", timezone: "Europe/Paris", latitude: 49.0097, longitude: 2.5479, searchRank: 100 },
  { iataCode: "FRA", name: "Frankfurt Airport", city: "Frankfurt", cityCode: "FRA", country: "Germany", countryCode: "DE", timezone: "Europe/Berlin", latitude: 50.0379, longitude: 8.5622, searchRank: 95 },
  { iataCode: "AMS", name: "Amsterdam Airport Schiphol", city: "Amsterdam", cityCode: "AMS", country: "Netherlands", countryCode: "NL", timezone: "Europe/Amsterdam", latitude: 52.3086, longitude: 4.7639, searchRank: 90 },
  { iataCode: "MAD", name: "Adolfo Suárez Madrid–Barajas Airport", city: "Madrid", cityCode: "MAD", country: "Spain", countryCode: "ES", timezone: "Europe/Madrid", latitude: 40.4719, longitude: -3.5626, searchRank: 85 },
  { iataCode: "BCN", name: "Barcelona–El Prat Airport", city: "Barcelona", cityCode: "BCN", country: "Spain", countryCode: "ES", timezone: "Europe/Madrid", latitude: 41.2971, longitude: 2.0785, searchRank: 80 },
  { iataCode: "ZUR", name: "Zurich Airport", city: "Zurich", cityCode: "ZRH", country: "Switzerland", countryCode: "CH", timezone: "Europe/Zurich", latitude: 47.4647, longitude: 8.5492, searchRank: 80 },
  { iataCode: "ZRH", name: "Zurich Airport", city: "Zurich", cityCode: "ZRH", country: "Switzerland", countryCode: "CH", timezone: "Europe/Zurich", latitude: 47.4647, longitude: 8.5492, searchRank: 80 },

  // Middle East
  { iataCode: "DXB", name: "Dubai International Airport", city: "Dubai", cityCode: "DXB", country: "United Arab Emirates", countryCode: "AE", timezone: "Asia/Dubai", latitude: 25.2528, longitude: 55.3644, searchRank: 100 },
  { iataCode: "AUH", name: "Abu Dhabi International Airport", city: "Abu Dhabi", cityCode: "AUH", country: "United Arab Emirates", countryCode: "AE", timezone: "Asia/Dubai", latitude: 24.4330, longitude: 54.6511, searchRank: 80 },
  { iataCode: "DOH", name: "Hamad International Airport", city: "Doha", cityCode: "DOH", country: "Qatar", countryCode: "QA", timezone: "Asia/Qatar", latitude: 25.2609, longitude: 51.6138, searchRank: 90 },

  // Asia
  { iataCode: "SIN", name: "Singapore Changi Airport", city: "Singapore", cityCode: "SIN", country: "Singapore", countryCode: "SG", timezone: "Asia/Singapore", latitude: 1.3644, longitude: 103.9915, searchRank: 100 },
  { iataCode: "HKG", name: "Hong Kong International Airport", city: "Hong Kong", cityCode: "HKG", country: "Hong Kong", countryCode: "HK", timezone: "Asia/Hong_Kong", latitude: 22.3080, longitude: 113.9185, searchRank: 95 },
  { iataCode: "NRT", name: "Narita International Airport", city: "Tokyo", cityCode: "TYO", country: "Japan", countryCode: "JP", timezone: "Asia/Tokyo", latitude: 35.7720, longitude: 140.3929, searchRank: 90 },
  { iataCode: "HND", name: "Tokyo Haneda Airport", city: "Tokyo", cityCode: "TYO", country: "Japan", countryCode: "JP", timezone: "Asia/Tokyo", latitude: 35.5494, longitude: 139.7798, searchRank: 90 },
  { iataCode: "ICN", name: "Incheon International Airport", city: "Seoul", cityCode: "SEL", country: "South Korea", countryCode: "KR", timezone: "Asia/Seoul", latitude: 37.4602, longitude: 126.4407, searchRank: 90 },
  { iataCode: "PEK", name: "Beijing Capital International Airport", city: "Beijing", cityCode: "BJS", country: "China", countryCode: "CN", timezone: "Asia/Shanghai", latitude: 40.0799, longitude: 116.6031, searchRank: 85 },
  { iataCode: "PVG", name: "Shanghai Pudong International Airport", city: "Shanghai", cityCode: "SHA", country: "China", countryCode: "CN", timezone: "Asia/Shanghai", latitude: 31.1434, longitude: 121.8052, searchRank: 85 },
  { iataCode: "BKK", name: "Suvarnabhumi Airport", city: "Bangkok", cityCode: "BKK", country: "Thailand", countryCode: "TH", timezone: "Asia/Bangkok", latitude: 13.6900, longitude: 100.7501, searchRank: 85 },
  { iataCode: "KUL", name: "Kuala Lumpur International Airport", city: "Kuala Lumpur", cityCode: "KUL", country: "Malaysia", countryCode: "MY", timezone: "Asia/Kuala_Lumpur", latitude: 2.7456, longitude: 101.7099, searchRank: 80 },
  { iataCode: "MNL", name: "Ninoy Aquino International Airport", city: "Manila", cityCode: "MNL", country: "Philippines", countryCode: "PH", timezone: "Asia/Manila", latitude: 14.5086, longitude: 121.0197, searchRank: 75 },

  // South Asia
  { iataCode: "BOM", name: "Chhatrapati Shivaji Maharaj International Airport", city: "Mumbai", cityCode: "BOM", country: "India", countryCode: "IN", timezone: "Asia/Kolkata", latitude: 19.0896, longitude: 72.8656, searchRank: 85 },
  { iataCode: "DEL", name: "Indira Gandhi International Airport", city: "New Delhi", cityCode: "DEL", country: "India", countryCode: "IN", timezone: "Asia/Kolkata", latitude: 28.5562, longitude: 77.1000, searchRank: 85 },

  // Australia + Oceania
  { iataCode: "SYD", name: "Sydney Kingsford Smith Airport", city: "Sydney", cityCode: "SYD", country: "Australia", countryCode: "AU", timezone: "Australia/Sydney", latitude: -33.9399, longitude: 151.1753, searchRank: 90 },
  { iataCode: "MEL", name: "Melbourne Airport", city: "Melbourne", cityCode: "MEL", country: "Australia", countryCode: "AU", timezone: "Australia/Melbourne", latitude: -37.6690, longitude: 144.8410, searchRank: 80 },

  // Africa
  { iataCode: "JNB", name: "O.R. Tambo International Airport", city: "Johannesburg", cityCode: "JNB", country: "South Africa", countryCode: "ZA", timezone: "Africa/Johannesburg", latitude: -26.1367, longitude: 28.2411, searchRank: 80 },

  // South America
  { iataCode: "GRU", name: "São Paulo/Guarulhos International Airport", city: "São Paulo", cityCode: "SAO", country: "Brazil", countryCode: "BR", timezone: "America/Sao_Paulo", latitude: -23.4356, longitude: -46.4731, searchRank: 80 },
  { iataCode: "EZE", name: "Ministro Pistarini International Airport", city: "Buenos Aires", cityCode: "BUE", country: "Argentina", countryCode: "AR", timezone: "America/Argentina/Buenos_Aires", latitude: -34.8222, longitude: -58.5358, searchRank: 75 },
];

// ─────────────────────────────────────────────────────────────
// Airline seed data
// ─────────────────────────────────────────────────────────────

const airlines = [
  // Oneworld
  { iataCode: "AA", name: "American Airlines", alliance: "ONEWORLD" },
  { iataCode: "BA", name: "British Airways", alliance: "ONEWORLD" },
  { iataCode: "IB", name: "Iberia", alliance: "ONEWORLD" },
  { iataCode: "QF", name: "Qantas", alliance: "ONEWORLD" },
  { iataCode: "CX", name: "Cathay Pacific", alliance: "ONEWORLD" },
  { iataCode: "QR", name: "Qatar Airways", alliance: "ONEWORLD" },
  { iataCode: "MH", name: "Malaysia Airlines", alliance: "ONEWORLD" },
  { iataCode: "JL", name: "Japan Airlines", alliance: "ONEWORLD" },
  { iataCode: "RJ", name: "Royal Jordanian", alliance: "ONEWORLD" },
  { iataCode: "FJ", name: "Fiji Airways", alliance: "ONEWORLD" },

  // Star Alliance
  { iataCode: "UA", name: "United Airlines", alliance: "STAR_ALLIANCE" },
  { iataCode: "LH", name: "Lufthansa", alliance: "STAR_ALLIANCE" },
  { iataCode: "SQ", name: "Singapore Airlines", alliance: "STAR_ALLIANCE" },
  { iataCode: "AC", name: "Air Canada", alliance: "STAR_ALLIANCE" },
  { iataCode: "NH", name: "ANA (All Nippon Airways)", alliance: "STAR_ALLIANCE" },
  { iataCode: "TK", name: "Turkish Airlines", alliance: "STAR_ALLIANCE" },
  { iataCode: "OS", name: "Austrian Airlines", alliance: "STAR_ALLIANCE" },
  { iataCode: "LO", name: "LOT Polish Airlines", alliance: "STAR_ALLIANCE" },
  { iataCode: "CA", name: "Air China", alliance: "STAR_ALLIANCE" },
  { iataCode: "AI", name: "Air India", alliance: "STAR_ALLIANCE" },

  // SkyTeam
  { iataCode: "DL", name: "Delta Air Lines", alliance: "SKYTEAM" },
  { iataCode: "AF", name: "Air France", alliance: "SKYTEAM" },
  { iataCode: "KL", name: "KLM Royal Dutch Airlines", alliance: "SKYTEAM" },
  { iataCode: "KE", name: "Korean Air", alliance: "SKYTEAM" },
  { iataCode: "MU", name: "China Eastern Airlines", alliance: "SKYTEAM" },
  { iataCode: "SV", name: "Saudia", alliance: "SKYTEAM" },
  { iataCode: "AM", name: "Aeromexico", alliance: "SKYTEAM" },
  { iataCode: "AZ", name: "ITA Airways", alliance: "SKYTEAM" },

  // Independent premium
  { iataCode: "EK", name: "Emirates", alliance: null },
  { iataCode: "EY", name: "Etihad Airways", alliance: null },
  { iataCode: "VS", name: "Virgin Atlantic", alliance: null },
];

// ─────────────────────────────────────────────────────────────
// Subscription plans
// ─────────────────────────────────────────────────────────────

const subscriptionPlans = [
  {
    tier: "FREE" as const,
    name: "Explorer",
    monthlyUsdCents: 0,
    alertLimit: 3,
    searchHistoryDays: 7,
    features: [
      "Up to 3 price alerts",
      "7-day search history",
      "Business & First class search",
      "Basic filters",
    ],
  },
  {
    tier: "PRO" as const,
    name: "Voyager",
    monthlyUsdCents: 1299,
    alertLimit: 25,
    searchHistoryDays: 90,
    features: [
      "Up to 25 price alerts",
      "90-day search history",
      "Flexible date scanning",
      "Multi-origin alerts",
      "Deal score insights",
      "Priority support",
    ],
  },
  {
    tier: "ELITE" as const,
    name: "Elite",
    monthlyUsdCents: 3999,
    alertLimit: 999,
    searchHistoryDays: 365,
    features: [
      "Unlimited price alerts",
      "1-year search history",
      "Historical price trends",
      "Region-wide deal scanning",
      "API access (beta)",
      "Dedicated support",
    ],
  },
];

// ─────────────────────────────────────────────────────────────
// Run seed
// ─────────────────────────────────────────────────────────────

async function main() {
  console.log("🌱 Seeding database...\n");

  // Upsert airports
  console.log(`✈️  Seeding ${airports.length} airports...`);
  for (const airport of airports) {
    await prisma.airport.upsert({
      where: { iataCode: airport.iataCode },
      update: airport,
      create: airport,
    });
  }
  console.log("   ✓ Airports done");

  // Upsert airlines
  console.log(`🛩️  Seeding ${airlines.length} airlines...`);
  for (const airline of airlines) {
    await prisma.airline.upsert({
      where: { iataCode: airline.iataCode },
      update: airline,
      create: airline,
    });
  }
  console.log("   ✓ Airlines done");

  // Upsert subscription plans
  console.log("💳 Seeding subscription plans...");
  for (const plan of subscriptionPlans) {
    await prisma.subscriptionPlan.upsert({
      where: { tier: plan.tier },
      update: { ...plan, features: plan.features },
      create: { ...plan, features: plan.features },
    });
  }
  console.log("   ✓ Subscription plans done");

  console.log("\n✅ Seed complete!");
  console.log(`   ${airports.length} airports`);
  console.log(`   ${airlines.length} airlines`);
  console.log(`   ${subscriptionPlans.length} subscription plans`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
