import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getFlightProvider } from "@/lib/providers";
import { scoreOffers, getDealTier } from "@/lib/scoring/dealScore";
import { DealBadge } from "@/components/results/DealBadge";
import { formatPrice } from "@/lib/utils/currency";
import { formatDurationMinutes } from "@/lib/utils/dates";
import { CABIN_LABELS } from "@/types";

// Show a curated selection of "deals of the day" using the mock provider
const SAMPLE_ROUTES = [
  { from: "JFK", to: "LHR", cabin: "BUSINESS" as const },
  { from: "LAX", to: "NRT", cabin: "BUSINESS" as const },
  { from: "SFO", to: "CDG", cabin: "FIRST" as const },
];

async function getDate(offsetDays: number): Promise<string> {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export async function FeaturedDeals() {
  const provider = getFlightProvider();
  const departureDate = await getDate(30);

  const results = await Promise.allSettled(
    SAMPLE_ROUTES.map((r) =>
      provider.searchFlights({
        originCode: r.from,
        destinationCode: r.to,
        departureDate,
        cabinClass: r.cabin,
        adults: 1,
        children: 0,
        infants: 0,
        currency: "USD",
        tripType: "ONE_WAY",
      })
    )
  );

  const deals = results
    .flatMap((r) => (r.status === "fulfilled" ? scoreOffers(r.value.offers) : []))
    .filter((o) => (o.dealScore ?? 0) >= 55)
    .sort((a, b) => (b.dealScore ?? 0) - (a.dealScore ?? 0))
    .slice(0, 6);

  if (deals.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {deals.map((offer) => {
        const firstSeg = offer.segments[0]!;
        const lastSeg = offer.segments[offer.segments.length - 1]!;
        const tier = getDealTier(offer.dealScore ?? 0);

        const params = new URLSearchParams({
          origin: firstSeg.departureCode,
          destination: lastSeg.arrivalCode,
          departureDate,
          cabinClass: offer.cabinClass,
          adults: "1",
          children: "0",
          infants: "0",
          currency: "USD",
          tripType: "ONE_WAY",
        });

        return (
          <Link
            key={offer.id}
            href={`/flight/${offer.id}?${params}`}
            className="group relative overflow-hidden rounded-xl border bg-card p-5 transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <div className="mb-3 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-lg font-extrabold">
                  <span>{firstSeg.departureCode}</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  <span>{lastSeg.arrivalCode}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {firstSeg.airlineName} · {CABIN_LABELS[offer.cabinClass]}
                </p>
              </div>
              <DealBadge score={offer.dealScore ?? 0} tier={tier} showScore={false} />
            </div>

            <div className="flex items-end justify-between">
              <div>
                <p className="text-2xl font-extrabold price-text">
                  {formatPrice(offer.totalPrice, offer.currency)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {offer.stops === 0 ? "Non-stop" : `${offer.stops} stop${offer.stops > 1 ? "s" : ""}`}
                  {" · "}
                  {formatDurationMinutes(offer.totalDuration)}
                </p>
              </div>
              <span className="text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                View →
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
