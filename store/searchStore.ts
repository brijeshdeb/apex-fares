/**
 * store/searchStore.ts
 *
 * Zustand store for client-side search and filter state.
 *
 * Keeps the active filters and sort preference in sync across
 * the search results page without causing full navigations.
 */

import { create } from "zustand";
import type { FilterState, SortOption, NormalizedFlightOffer } from "@/types";
import { DEFAULT_FILTER_STATE } from "@/types";

// ─────────────────────────────────────────────────────────────
// Store shape
// ─────────────────────────────────────────────────────────────

interface SearchStore {
  // Current sort selection
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;

  // Active filters
  filters: FilterState;
  setFilter: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  resetFilters: () => void;

  // Whether the filter sidebar is open (mobile)
  filtersOpen: boolean;
  setFiltersOpen: (open: boolean) => void;
  toggleFilters: () => void;

  // Selected offer for detail preview (optional)
  selectedOfferId: string | null;
  setSelectedOfferId: (id: string | null) => void;

  // Computed: apply filters + sort to a list of offers
  applyFilters: (offers: NormalizedFlightOffer[]) => NormalizedFlightOffer[];
}

// ─────────────────────────────────────────────────────────────
// Store implementation
// ─────────────────────────────────────────────────────────────

export const useSearchStore = create<SearchStore>((set, get) => ({
  sortBy: "cheapest",
  setSortBy: (sort) => set({ sortBy: sort }),

  filters: { ...DEFAULT_FILTER_STATE },
  setFilter: (key, value) =>
    set((state) => ({
      filters: { ...state.filters, [key]: value },
    })),
  resetFilters: () => set({ filters: { ...DEFAULT_FILTER_STATE } }),

  filtersOpen: false,
  setFiltersOpen: (open) => set({ filtersOpen: open }),
  toggleFilters: () => set((state) => ({ filtersOpen: !state.filtersOpen })),

  selectedOfferId: null,
  setSelectedOfferId: (id) => set({ selectedOfferId: id }),

  applyFilters: (offers) => {
    const { filters, sortBy } = get();

    let result = offers.filter((offer) => {
      // Price filter
      if (filters.maxPrice !== null && offer.totalPrice > filters.maxPrice) {
        return false;
      }

      // Stops filter
      if (filters.stops.length > 0 && !filters.stops.includes(offer.stops)) {
        return false;
      }

      // Airline filter
      if (filters.airlines.length > 0) {
        const offerAirlines = offer.segments.map((s) => s.airlineCode);
        if (!offerAirlines.some((a) => filters.airlines.includes(a))) {
          return false;
        }
      }

      // Direct only
      if (filters.directOnly && offer.stops !== 0) {
        return false;
      }

      // Refundable only
      if (filters.refundableOnly && !offer.isRefundable) {
        return false;
      }

      // Baggage only
      if (filters.baggageOnly && !offer.baggageIncluded) {
        return false;
      }

      // Max duration
      if (filters.maxDuration !== null && offer.totalDuration > filters.maxDuration) {
        return false;
      }

      // Departure time filter (first segment)
      const firstSeg = offer.segments[0];
      if (firstSeg) {
        const depHour = new Date(firstSeg.departureTime).getUTCHours();
        const [minHour, maxHour] = filters.departureTimeRange;
        if (depHour < (minHour ?? 0) || depHour > (maxHour ?? 24)) {
          return false;
        }
      }

      return true;
    });

    // Sort
    switch (sortBy) {
      case "cheapest":
        result.sort((a, b) => a.totalPrice - b.totalPrice);
        break;
      case "fastest":
        result.sort((a, b) => a.totalDuration - b.totalDuration);
        break;
      case "best":
        result.sort((a, b) => (b.dealScore ?? 0) - (a.dealScore ?? 0));
        break;
    }

    return result;
  },
}));
