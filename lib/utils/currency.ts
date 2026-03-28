/**
 * lib/utils/currency.ts
 *
 * Helpers for formatting currency amounts.
 */

/**
 * Format a price for display.
 * e.g. formatPrice(2450, "USD") → "$2,450"
 *      formatPrice(2450.50, "EUR") → "€2,451"
 */
export function formatPrice(
  amount: number,
  currency: string = "USD",
  options: { compact?: boolean; decimals?: boolean } = {}
): string {
  const { compact = false, decimals = false } = options;

  if (compact && amount >= 1000) {
    const k = amount / 1000;
    const formatted = k % 1 === 0 ? k.toFixed(0) : k.toFixed(1);
    return `${getCurrencySymbol(currency)}${formatted}k`;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(amount);
}

/**
 * Get just the currency symbol.
 * e.g. getCurrencySymbol("USD") → "$"
 */
export function getCurrencySymbol(currency: string): string {
  return (
    new Intl.NumberFormat("en-US", { style: "currency", currency })
      .formatToParts(0)
      .find((p) => p.type === "currency")?.value ?? currency
  );
}

/**
 * Commonly used currencies in premium travel.
 */
export const SUPPORTED_CURRENCIES = [
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
  { code: "AUD", label: "Australian Dollar", symbol: "A$" },
  { code: "CAD", label: "Canadian Dollar", symbol: "C$" },
  { code: "SGD", label: "Singapore Dollar", symbol: "S$" },
  { code: "HKD", label: "Hong Kong Dollar", symbol: "HK$" },
  { code: "JPY", label: "Japanese Yen", symbol: "¥" },
  { code: "CHF", label: "Swiss Franc", symbol: "CHF" },
  { code: "AED", label: "UAE Dirham", symbol: "AED" },
  { code: "QAR", label: "Qatari Riyal", symbol: "QAR" },
] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]["code"];
