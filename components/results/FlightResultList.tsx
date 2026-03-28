"use client";

import { useSearchStore } from "@/store/searchStore";
import { FlightResultCard } from "./FlightResultCard";
import { SortBar } from "./SortBar";
import { EmptyState } from "@/components/shared/EmptyState";
import type { NormalizedFlightOffer } from "@/types";

interface FlightResultListProps {
  offers: (NormalizedFlightOffer & { dealScore?: number; isDeal?: boolean })[];
  searchParams: Record<string, string | string[] | undefined>;
}

export function FlightResultList({ offers, searchParams }: FlightResultListProps) {
  const { applyFilters, selectedOfferId, setSelectedOfferId } =
    useSearchStore();

  const filtered = applyFilters(offers);

  return (
    <div className="flex flex-col gap-4">
      <SortBar totalCount={offers.length} filteredCount={filtered.length} />

      {filtered.length === 0 ? (
        <EmptyState
          title="No flights match your filters"
          description="Try adjusting or resetting your filters to see more results."
          action={{
            label: "Reset filters",
            onClick: () => useSearchStore.getState().resetFilters(),
          }}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((offer) => (
            <FlightResultCard
              key={offer.id}
              offer={offer}
              searchParams={searchParams}
              isSelected={offer.id === selectedOfferId}
              onSelect={() =>
                setSelectedOfferId(
                  offer.id === selectedOfferId ? null : offer.id
                )
              }
            />
          ))}
        </div>
      )}

      {filtered.length > 0 && (
        <p className="py-4 text-center text-xs text-muted-foreground">
          Showing {filtered.length} of {offers.length} results · Prices are
          indicative
        </p>
      )}
    </div>
  );
}
