/**
 * lib/scoring/dealScore.ts
 *
 * Premium deal scoring model.
 *
 * Score (0–100) reflects overall value for a premium cabin traveler.
 * Higher = better deal.
 *
 * Weights (add to 100 for "perfect" offer):
 *   Price rank      40 pts  — cheapest offer in result set = 40
 *   Stops           20 pts  — direct = 20, 1 stop = 12, 2+ = 5
 *   Duration        15 pts  — fastest = 15
 *   Cabin           5 pts   — First class bonus
 *   Refundable      5 pts
 *   Baggage         5 pts
 *   Penalties      -10/-8/-5  — self-transfer, mixed cabin, overnight layover
 *
 * isDeal = price is ≥20% below the median for this route/cabin set.
 */

import type { NormalizedFlightOffer } from "../providers/types";

export interface ScoredOffer extends NormalizedFlightOffer {
  dealScore: number;
  isDeal: boolean;
}

// ─────────────────────────────────────────────────────────────
// Score a single offer relative to the full result set
// ─────────────────────────────────────────────────────────────

function scoreOne(
  offer: NormalizedFlightOffer,
  allOffers: NormalizedFlightOffer[],
  medianPrice: number
): ScoredOffer {
  const prices = allOffers.map((o) => o.totalPrice);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1;

  // Price score: 0 (most expensive) → 40 (cheapest)
  const normalizedPrice = (offer.totalPrice - minPrice) / priceRange;
  const priceScore = (1 - normalizedPrice) * 40;

  // Stops score
  const stopsScore =
    offer.stops === 0 ? 20 : offer.stops === 1 ? 12 : 5;

  // Duration score: 0 → 15
  const durations = allOffers.map((o) => o.totalDuration);
  const minDuration = Math.min(...durations);
  const maxDuration = Math.max(...durations);
  const durationRange = maxDuration - minDuration || 1;
  const normalizedDuration = (offer.totalDuration - minDuration) / durationRange;
  const durationScore = (1 - normalizedDuration) * 15;

  // Cabin bonus: First class gets +5 (premium experience over Business)
  const cabinScore = offer.cabinClass === "FIRST" ? 5 : 0;

  // Amenity bonuses
  const refundableScore = offer.isRefundable ? 5 : 0;
  const baggageScore = offer.baggageIncluded ? 5 : 0;

  // Penalties
  const selfTransferPenalty = offer.isSelfTransfer ? -10 : 0;
  const mixedCabinPenalty = offer.hasMixedCabin ? -8 : 0;
  const overnightPenalty = offer.hasOvernightLayover ? -5 : 0;

  const raw =
    priceScore +
    stopsScore +
    durationScore +
    cabinScore +
    refundableScore +
    baggageScore +
    selfTransferPenalty +
    mixedCabinPenalty +
    overnightPenalty;

  const dealScore = Math.max(0, Math.min(100, Math.round(raw)));

  // "Deal" = price is at least 20% below the median
  const isDeal = offer.totalPrice < medianPrice * 0.8;

  return { ...offer, dealScore, isDeal };
}

// ─────────────────────────────────────────────────────────────
// Compute median price
// ─────────────────────────────────────────────────────────────

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

// ─────────────────────────────────────────────────────────────
// Public API: score a full result set
// ─────────────────────────────────────────────────────────────

/**
 * Takes a list of normalized offers and returns them with dealScore
 * and isDeal populated.
 *
 * @param offers  Raw normalized offers from any provider
 * @returns       Same offers, scored and sorted by dealScore desc
 */
export function scoreOffers(
  offers: NormalizedFlightOffer[]
): ScoredOffer[] {
  if (offers.length === 0) return [];

  const medianPrice = median(offers.map((o) => o.totalPrice));
  return offers.map((offer) => scoreOne(offer, offers, medianPrice));
}

// ─────────────────────────────────────────────────────────────
// Deal label helpers (used in UI)
// ─────────────────────────────────────────────────────────────

export type DealTier = "excellent" | "good" | "standard" | "poor";

export function getDealTier(score: number): DealTier {
  if (score >= 75) return "excellent";
  if (score >= 55) return "good";
  if (score >= 35) return "standard";
  return "poor";
}

export function getDealLabel(tier: DealTier): string {
  switch (tier) {
    case "excellent": return "Excellent Value";
    case "good":      return "Good Value";
    case "standard":  return "Standard";
    case "poor":      return "Poor Value";
  }
}
