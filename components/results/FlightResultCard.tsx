"use client";

import Link from "next/link";
import { Clock, Luggage, RefreshCw, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { DealBadge } from "./DealBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils/currency";
import { formatTime, formatDurationMinutes } from "@/lib/utils/dates";
import { getDealTier } from "@/lib/scoring/dealScore";
import { CABIN_LABELS } from "@/types";
import type { NormalizedFlightOffer } from "@/types";

interface FlightResultCardProps {
  offer: NormalizedFlightOffer & { dealScore?: number; isDeal?: boolean };
  searchParams: Record<string, string | string[] | undefined>;
  isSelected?: boolean;
  onSelect?: () => void;
}

export function FlightResultCard({
  offer,
  searchParams,
  isSelected = false,
  onSelect,
}: FlightResultCardProps) {
  const firstSeg = offer.segments[0];
  const lastSeg = offer.segments[offer.segments.length - 1];
  if (!firstSeg || !lastSeg) return null;
  const score = offer.dealScore ?? 0;
  const tier = getDealTier(score);

  // Build detail URL with back-navigation params
  const detailParams = new URLSearchParams();
  const keys = [
    "origin", "destination", "departureDate", "returnDate",
    "cabinClass", "adults", "children", "infants", "currency", "tripType",
  ];
  for (const k of keys) {
    const v = searchParams[k];
    if (typeof v === "string") detailParams.set(k, v);
  }

  const detailUrl = `/flight/${offer.id}?${detailParams.toString()}`;

  return (
    <div
      className={cn(
        "card-hover group relative rounded-xl border bg-background p-4 transition-all",
        isSelected && "ring-2 ring-primary"
      )}
      onClick={onSelect}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {/* Airline */}
        <div className="flex items-center gap-3 sm:w-32 sm:shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-xs font-bold">
            {firstSeg.airlineCode}
          </div>
          <div className="sm:hidden">
            <p className="text-sm font-medium">{firstSeg.airlineName}</p>
            <p className="text-xs text-muted-foreground">{CABIN_LABELS[offer.cabinClass]}</p>
          </div>
        </div>

        {/* Route + times */}
        <div className="flex flex-1 items-center gap-2">
          <div className="text-center">
            <p className="text-lg font-bold tabular-nums">
              {formatTime(firstSeg.departureTime)}
            </p>
            <p className="text-xs font-medium text-muted-foreground">
              {firstSeg.departureCode}
            </p>
          </div>

          <div className="flex flex-1 flex-col items-center gap-1 px-2">
            <p className="text-xs text-muted-foreground">
              {formatDurationMinutes(offer.totalDuration)}
            </p>
            <div className="flex w-full items-center gap-1">
              <div className="h-px flex-1 bg-border" />
              {offer.stops === 0 ? (
                <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />
              ) : (
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: offer.stops }).map((_, i) => (
                    <div
                      key={i}
                      className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60"
                    />
                  ))}
                </div>
              )}
              <div className="h-px flex-1 bg-border" />
            </div>
            <p className="text-xs text-muted-foreground">
              {offer.stops === 0
                ? "Non-stop"
                : `${offer.stops} stop${offer.stops > 1 ? "s" : ""}`}
            </p>
          </div>

          <div className="text-center">
            <p className="text-lg font-bold tabular-nums">
              {formatTime(lastSeg.arrivalTime)}
            </p>
            <p className="text-xs font-medium text-muted-foreground">
              {lastSeg.arrivalCode}
            </p>
          </div>
        </div>

        {/* Airline name (desktop) */}
        <div className="hidden sm:block sm:w-28 sm:shrink-0">
          <p className="truncate text-sm font-medium">{firstSeg.airlineName}</p>
          <p className="text-xs text-muted-foreground">
            {CABIN_LABELS[offer.cabinClass]}
          </p>
        </div>

        {/* Price + CTA */}
        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
          {score > 0 && (
            <div className="hidden sm:block">
              <DealBadge score={score} tier={tier} />
            </div>
          )}
          <div className="sm:text-right">
            <p className="text-xl font-extrabold price-text">
              {formatPrice(offer.totalPrice, offer.currency)}
            </p>
            <p className="text-xs text-muted-foreground">per person</p>
          </div>

          <Button asChild size="sm" className="shrink-0">
            <Link href={detailUrl}>View deal</Link>
          </Button>
        </div>
      </div>

      {/* Fare attributes row */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
        {offer.baggageIncluded && (
          <span className="flex items-center gap-1">
            <Luggage className="h-3 w-3 text-emerald-500" />
            Baggage included
          </span>
        )}
        {offer.isRefundable && (
          <span className="flex items-center gap-1">
            <RefreshCw className="h-3 w-3 text-blue-500" />
            Refundable
          </span>
        )}
        {offer.hasOvernightLayover && (
          <Badge variant="secondary" className="text-xs">Overnight</Badge>
        )}
        {offer.isSelfTransfer && (
          <Badge variant="outline" className="border-orange-300 text-xs text-orange-600 dark:border-orange-700 dark:text-orange-400">
            Self-transfer
          </Badge>
        )}
        <span className="ml-auto flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {formatDurationMinutes(offer.totalDuration)}
        </span>
      </div>
    </div>
  );
}
