import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Clock, Luggage, RefreshCw, Star } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DealBadge } from "@/components/results/DealBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getFlightProvider } from "@/lib/providers";
import { scoreOffers, getDealTier } from "@/lib/scoring/dealScore";
import { formatPrice } from "@/lib/utils/currency";
import { formatTime, formatShortDate, formatDurationMinutes } from "@/lib/utils/dates";
import { CABIN_LABELS } from "@/types";
import type { NormalizedFlightOffer, NormalizedSegment } from "@/types";

interface FlightDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
  searchParams,
}: FlightDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const sp = await searchParams;
  const origin = typeof sp.origin === "string" ? sp.origin : "";
  const destination = typeof sp.destination === "string" ? sp.destination : "";

  return {
    title:
      origin && destination
        ? `Flight ${origin} → ${destination}`
        : `Flight Details`,
    description: `View full details and pricing for flight ${id}.`,
  };
}

export default async function FlightDetailPage({
  params,
  searchParams,
}: FlightDetailPageProps) {
  const { id } = await params;
  const sp = await searchParams;

  const provider = getFlightProvider();
  let offer: NormalizedFlightOffer | null = null;

  if (provider.getOfferById) {
    offer = await provider.getOfferById(id).catch(() => null);
  }

  if (!offer) {
    const origin = typeof sp.origin === "string" ? sp.origin : "";
    const destination = typeof sp.destination === "string" ? sp.destination : "";
    const departureDate = typeof sp.departureDate === "string" ? sp.departureDate : "";

    if (origin && destination && departureDate) {
      const result = await provider
        .searchFlights({
          originCode: origin,
          destinationCode: destination,
          departureDate,
          returnDate: typeof sp.returnDate === "string" ? sp.returnDate : undefined,
          cabinClass: (typeof sp.cabinClass === "string"
            ? sp.cabinClass
            : "BUSINESS") as NormalizedFlightOffer["cabinClass"],
          adults: Number(sp.adults ?? 1),
          children: Number(sp.children ?? 0),
          infants: Number(sp.infants ?? 0),
          currency: typeof sp.currency === "string" ? sp.currency : "USD",
          tripType:
            typeof sp.tripType === "string"
              ? (sp.tripType as "ONE_WAY" | "ROUND_TRIP")
              : "ONE_WAY",
        })
        .catch(() => null);

      if (result) {
        const scored = scoreOffers(result.offers);
        offer = scored.find((o) => o.id === id) ?? null;
      }
    }
  }

  if (!offer) notFound();

  // TypeScript narrowing after notFound()
  const resolvedOffer = offer as NormalizedFlightOffer;
  const scored = scoreOffers([resolvedOffer]);
  const scoredOffer = scored[0]!;
  const tier = getDealTier(scoredOffer.dealScore ?? 0);
  const backUrl = buildBackUrl(sp);

  const firstSeg = resolvedOffer.segments[0];
  const lastSeg = resolvedOffer.segments[resolvedOffer.segments.length - 1];

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1 bg-muted/20 py-8">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <Link
            href={backUrl}
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to results
          </Link>

          {/* Hero card */}
          <Card className="mb-6 overflow-hidden">
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl font-extrabold tracking-tight">
                      {firstSeg?.departureCode ?? "—"}
                    </span>
                    <span className="text-muted-foreground">→</span>
                    <span className="text-3xl font-extrabold tracking-tight">
                      {lastSeg?.arrivalCode ?? "—"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span>
                      {firstSeg
                        ? formatShortDate(firstSeg.departureTime)
                        : "—"}
                    </span>
                    <span>·</span>
                    <span>{CABIN_LABELS[resolvedOffer.cabinClass]}</span>
                    <span>·</span>
                    <span>
                      {resolvedOffer.stops === 0
                        ? "Non-stop"
                        : `${resolvedOffer.stops} stop${resolvedOffer.stops > 1 ? "s" : ""}`}
                    </span>
                    <span>·</span>
                    <span>{formatDurationMinutes(resolvedOffer.totalDuration)}</span>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <p className="text-3xl font-extrabold price-text">
                    {formatPrice(resolvedOffer.totalPrice, resolvedOffer.currency)}
                  </p>
                  <p className="text-xs text-muted-foreground">per person</p>
                  <DealBadge score={scoredOffer.dealScore ?? 0} tier={tier} />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Segments */}
          <h2 className="mb-4 text-lg font-semibold">Flight segments</h2>
          <div className="space-y-4">
            {resolvedOffer.segments.map((seg) => (
              <SegmentCard key={seg.segmentOrder} segment={seg} />
            ))}
          </div>

          {/* Fare conditions */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="text-base">Fare conditions</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <ConditionItem
                icon={<RefreshCw className="h-4 w-4" />}
                label="Refundable"
                value={resolvedOffer.isRefundable ? "Yes" : "No"}
                positive={resolvedOffer.isRefundable}
              />
              <ConditionItem
                icon={<Luggage className="h-4 w-4" />}
                label="Checked baggage"
                value={resolvedOffer.baggageIncluded ? "Included" : "Not included"}
                positive={resolvedOffer.baggageIncluded}
              />
              <ConditionItem
                icon={<Star className="h-4 w-4" />}
                label="Deal score"
                value={`${Math.round(scoredOffer.dealScore ?? 0)} / 100`}
                positive={(scoredOffer.dealScore ?? 0) >= 60}
              />
            </CardContent>
          </Card>

          {/* Book CTA */}
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-end">
            <p className="text-sm text-muted-foreground">
              Price shown is per adult. Taxes may apply at checkout.
            </p>
            <Button size="lg" className="w-full sm:w-auto">
              Continue to booking →
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function SegmentCard({ segment }: { segment: NormalizedSegment }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="text-left">
            <p className="text-2xl font-bold">{segment.departureCode}</p>
            <p className="text-sm font-medium">
              {formatTime(segment.departureTime)}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatShortDate(segment.departureTime)}
            </p>
          </div>

          <div className="flex flex-1 flex-col items-center gap-1">
            <p className="text-xs text-muted-foreground">
              {formatDurationMinutes(segment.duration)}
            </p>
            <div className="flex w-full items-center gap-1">
              <div className="h-px flex-1 bg-border" />
              <Clock className="h-3 w-3 shrink-0 text-muted-foreground" />
              <div className="h-px flex-1 bg-border" />
            </div>
            <p className="text-xs font-medium text-muted-foreground">
              {segment.airlineName} · {segment.flightNumber}
            </p>
          </div>

          <div className="text-right">
            <p className="text-2xl font-bold">{segment.arrivalCode}</p>
            <p className="text-sm font-medium">
              {formatTime(segment.arrivalTime)}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatShortDate(segment.arrivalTime)}
            </p>
          </div>
        </div>

        <Separator className="my-3" />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <Badge variant="outline" className="text-xs">
            {CABIN_LABELS[segment.cabinClass]}
          </Badge>
          {segment.aircraft && <span>Aircraft: {segment.aircraft}</span>}
          {segment.bookingClass && <span>Class: {segment.bookingClass}</span>}
          {segment.layoverMinutes !== undefined && segment.layoverMinutes > 0 && (
            <span>
              Layover: {formatDurationMinutes(segment.layoverMinutes)}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ConditionItem({
  icon,
  label,
  value,
  positive,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  positive: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
      <div
        className={`rounded-md p-1.5 ${
          positive
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
            : "bg-muted text-muted-foreground"
        }`}
      >
        {icon}
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function buildBackUrl(
  sp: Record<string, string | string[] | undefined>
): string {
  const pick = (key: string) =>
    typeof sp[key] === "string" ? (sp[key] as string) : undefined;

  const params = new URLSearchParams();
  const keys = [
    "origin", "destination", "departureDate", "returnDate",
    "cabinClass", "adults", "children", "infants", "currency", "tripType",
  ];
  for (const k of keys) {
    const v = pick(k);
    if (v) params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `/search?${qs}` : "/search";
}
