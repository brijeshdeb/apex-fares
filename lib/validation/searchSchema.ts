/**
 * lib/validation/searchSchema.ts
 *
 * Zod schemas for flight search input validation.
 * Used in the search form (client) and the API route (server).
 */

import { z } from "zod";

// ─────────────────────────────────────────────────────────────
// Enums
// ─────────────────────────────────────────────────────────────

export const CabinClassSchema = z.enum([
  "ECONOMY",
  "PREMIUM_ECONOMY",
  "BUSINESS",
  "FIRST",
]);

export const TripTypeSchema = z.enum(["ONE_WAY", "ROUND_TRIP", "MULTI_CITY"]);

export type CabinClass = z.infer<typeof CabinClassSchema>;
export type TripType = z.infer<typeof TripTypeSchema>;

// ─────────────────────────────────────────────────────────────
// Base search schema
// ─────────────────────────────────────────────────────────────

export const SearchFormSchema = z
  .object({
    tripType: TripTypeSchema,
    cabinClass: CabinClassSchema,
    originCode: z
      .string()
      .length(3, "Airport code must be 3 characters")
      .toUpperCase(),
    originLabel: z.string().default(""),
    destinationCode: z
      .string()
      .length(3, "Airport code must be 3 characters")
      .toUpperCase(),
    destinationLabel: z.string().default(""),
    departureDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
    returnDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
      .optional(),
    adults: z
      .number()
      .int()
      .min(1, "At least 1 adult required")
      .max(9, "Maximum 9 adults"),
    children: z.number().int().min(0).max(8).default(0),
    infants: z.number().int().min(0).max(4).default(0),
    currency: z.string().length(3).default("USD"),
    flexibleDates: z.boolean().default(false),
    nearbyAirports: z.boolean().default(false),
    directOnly: z.boolean().default(false),
  })
  .refine((data) => data.originCode !== data.destinationCode, {
    message: "Origin and destination cannot be the same",
    path: ["destinationCode"],
  })
  .refine(
    (data) => {
      if (data.tripType === "ROUND_TRIP") {
        return Boolean(data.returnDate);
      }
      return true;
    },
    {
      message: "Return date is required for round trips",
      path: ["returnDate"],
    }
  )
  .refine(
    (data) => {
      if (data.returnDate && data.departureDate) {
        return data.returnDate >= data.departureDate;
      }
      return true;
    },
    {
      message: "Return date must be on or after departure date",
      path: ["returnDate"],
    }
  )
  .refine(
    (data) => {
      const today = new Date().toISOString().split("T")[0] ?? "";
      return data.departureDate >= today;
    },
    {
      message: "Departure date cannot be in the past",
      path: ["departureDate"],
    }
  )
  .refine(
    (data) => {
      return data.infants <= data.adults;
    },
    {
      message: "Number of infants cannot exceed number of adults",
      path: ["infants"],
    }
  );

export type SearchFormValues = z.infer<typeof SearchFormSchema>;

// ─────────────────────────────────────────────────────────────
// API query params schema (string coercion for URL search params)
// ─────────────────────────────────────────────────────────────

export const SearchQueryParamsSchema = z
  .object({
    originCode: z.string().length(3).toUpperCase(),
    destinationCode: z.string().length(3).toUpperCase(),
    departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    tripType: TripTypeSchema.default("ONE_WAY"),
    cabinClass: CabinClassSchema.default("BUSINESS"),
    adults: z.coerce.number().int().min(1).max(9).default(1),
    children: z.coerce.number().int().min(0).max(8).default(0),
    infants: z.coerce.number().int().min(0).max(4).default(0),
    currency: z.string().length(3).default("USD"),
    directOnly: z
      .string()
      .optional()
      .transform((v) => v === "true"),
    flexibleDates: z
      .string()
      .optional()
      .transform((v) => v === "true"),
  })
  .refine((d) => d.originCode !== d.destinationCode, {
    message: "Origin and destination cannot be the same",
    path: ["destinationCode"],
  });

export type SearchQueryParams = z.infer<typeof SearchQueryParamsSchema>;

// ─────────────────────────────────────────────────────────────
// Helpers to convert between form values and URL params
// ─────────────────────────────────────────────────────────────

export function formValuesToSearchParams(
  values: SearchFormValues
): URLSearchParams {
  const params = new URLSearchParams({
    origin: values.originCode,
    destination: values.destinationCode,
    departureDate: values.departureDate,
    tripType: values.tripType,
    cabinClass: values.cabinClass,
    adults: String(values.adults),
    children: String(values.children),
    infants: String(values.infants),
    currency: values.currency,
  });

  if (values.returnDate) params.set("returnDate", values.returnDate);
  if (values.directOnly) params.set("directOnly", "true");

  return params;
}
