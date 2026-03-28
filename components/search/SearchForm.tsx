"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Search } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { AirportCombobox } from "./AirportCombobox";
import { CabinSelector } from "./CabinSelector";
import { PassengerSelector } from "./PassengerSelector";
import { DateRangePicker } from "./DateRangePicker";
import {
  SearchFormSchema,
  type SearchFormValues,
} from "@/lib/validation/searchSchema";
import type { SearchState } from "@/types";

interface SearchFormProps {
  compact?: boolean;
  initialValues?: Partial<SearchState>;
}

const DEFAULT_VALUES: SearchFormValues = {
  originCode: "",
  originLabel: "",
  destinationCode: "",
  destinationLabel: "",
  departureDate: "",
  returnDate: undefined,
  tripType: "ONE_WAY",
  cabinClass: "BUSINESS",
  adults: 1,
  children: 0,
  infants: 0,
  currency: "USD",
  flexibleDates: false,
  nearbyAirports: false,
  directOnly: false,
};

export function SearchForm({ compact = false, initialValues }: SearchFormProps) {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SearchFormValues>({
    resolver: zodResolver(SearchFormSchema),
    defaultValues: mergeDefaults(initialValues),
  });

  const tripType = watch("tripType");
  const originCode = watch("originCode");
  const destinationCode = watch("destinationCode");
  const originLabel = watch("originLabel");
  const destinationLabel = watch("destinationLabel");

  const swapAirports = () => {
    const oc = originCode;
    const ol = originLabel;
    setValue("originCode", destinationCode);
    setValue("originLabel", destinationLabel);
    setValue("destinationCode", oc);
    setValue("destinationLabel", ol);
  };

  const onSubmit = (data: SearchFormValues) => {
    const params = new URLSearchParams({
      origin: data.originCode,
      originLabel: data.originLabel,
      destination: data.destinationCode,
      destinationLabel: data.destinationLabel,
      departureDate: data.departureDate,
      cabinClass: data.cabinClass,
      adults: String(data.adults),
      children: String(data.children),
      infants: String(data.infants),
      currency: data.currency,
      tripType: data.tripType,
    });

    if (data.returnDate) params.set("returnDate", data.returnDate);
    if (data.directOnly) params.set("directOnly", "true");

    router.push(`/search?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn(
        "rounded-xl bg-background shadow-sm",
        compact ? "p-2" : "p-4"
      )}
    >
      {/* Trip type toggle (hidden in compact mode) */}
      {!compact && (
        <div className="mb-4 flex gap-2">
          {(["ONE_WAY", "ROUND_TRIP"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setValue("tripType", type);
                if (type === "ONE_WAY") setValue("returnDate", undefined);
              }}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                tripType === type
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent"
              )}
            >
              {type === "ONE_WAY" ? "One way" : "Round trip"}
            </button>
          ))}
        </div>
      )}

      {/* Main row */}
      <div
        className={cn(
          "grid gap-2",
          compact
            ? "grid-cols-[1fr_auto_1fr_1fr_auto_auto_auto]"
            : "grid-cols-1 sm:grid-cols-[1fr_auto_1fr] lg:grid-cols-[1fr_auto_1fr_1fr_1fr_auto]"
        )}
      >
        {/* Origin */}
        <Controller
          name="originCode"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-1">
              {!compact && (
                <label className="text-xs font-medium text-muted-foreground">
                  From
                </label>
              )}
              <AirportCombobox
                value={field.value}
                label={originLabel}
                onSelect={(code, label) => {
                  setValue("originCode", code);
                  setValue("originLabel", label);
                }}
                placeholder="Origin"
              />
              {errors.originCode && (
                <p className="text-xs text-destructive">
                  {errors.originCode.message}
                </p>
              )}
            </div>
          )}
        />

        {/* Swap button */}
        <div className={cn("flex items-end", !compact && "pb-px")}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={swapAirports}
            aria-label="Swap airports"
          >
            <ArrowRightLeft className="h-4 w-4" />
          </Button>
        </div>

        {/* Destination */}
        <Controller
          name="destinationCode"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-1">
              {!compact && (
                <label className="text-xs font-medium text-muted-foreground">
                  To
                </label>
              )}
              <AirportCombobox
                value={field.value}
                label={destinationLabel}
                onSelect={(code, label) => {
                  setValue("destinationCode", code);
                  setValue("destinationLabel", label);
                }}
                placeholder="Destination"
              />
              {errors.destinationCode && (
                <p className="text-xs text-destructive">
                  {errors.destinationCode.message}
                </p>
              )}
            </div>
          )}
        />

        {/* Dates */}
        <Controller
          name="departureDate"
          control={control}
          render={() => (
            <div className="flex flex-col gap-1">
              {!compact && (
                <label className="text-xs font-medium text-muted-foreground">
                  Dates
                </label>
              )}
              <DateRangePicker
                departureDate={watch("departureDate")}
                returnDate={watch("returnDate")}
                tripType={tripType}
                onDepartureDateChange={(d) => setValue("departureDate", d)}
                onReturnDateChange={(d) => setValue("returnDate", d)}
              />
              {errors.departureDate && (
                <p className="text-xs text-destructive">
                  {errors.departureDate.message}
                </p>
              )}
            </div>
          )}
        />

        {/* Passengers */}
        <Controller
          name="adults"
          control={control}
          render={() => (
            <div className="flex flex-col gap-1">
              {!compact && (
                <label className="text-xs font-medium text-muted-foreground">
                  Passengers
                </label>
              )}
              <PassengerSelector
                value={{
                  adults: watch("adults"),
                  children: watch("children"),
                  infants: watch("infants"),
                }}
                onChange={({ adults, children, infants }) => {
                  setValue("adults", adults);
                  setValue("children", children);
                  setValue("infants", infants);
                }}
              />
            </div>
          )}
        />

        {/* Cabin */}
        {!compact && (
          <Controller
            name="cabinClass"
            control={control}
            render={({ field }) => (
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Cabin
                </label>
                <CabinSelector
                  value={field.value}
                  onChange={field.onChange}
                />
              </div>
            )}
          />
        )}

        {/* Search button */}
        <div className={cn("flex items-end", !compact && "pb-px")}>
          <Button type="submit" className="h-10 w-full gap-2 px-6">
            <Search className="h-4 w-4" />
            {!compact && "Search"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function mergeDefaults(
  initial?: Partial<SearchState>
): SearchFormValues {
  if (!initial) return DEFAULT_VALUES;
  return {
    ...DEFAULT_VALUES,
    originCode: initial.originCode ?? DEFAULT_VALUES.originCode,
    originLabel: initial.originLabel ?? DEFAULT_VALUES.originLabel,
    destinationCode: initial.destinationCode ?? DEFAULT_VALUES.destinationCode,
    destinationLabel: initial.destinationLabel ?? DEFAULT_VALUES.destinationLabel,
    departureDate: initial.departureDate ?? DEFAULT_VALUES.departureDate,
    returnDate: initial.returnDate,
    tripType: initial.tripType ?? DEFAULT_VALUES.tripType,
    cabinClass: initial.cabinClass ?? DEFAULT_VALUES.cabinClass,
    adults: initial.adults ?? DEFAULT_VALUES.adults,
    children: initial.children ?? DEFAULT_VALUES.children,
    infants: initial.infants ?? DEFAULT_VALUES.infants,
    currency: initial.currency ?? DEFAULT_VALUES.currency,
    directOnly: initial.directOnly ?? DEFAULT_VALUES.directOnly,
  };
}
