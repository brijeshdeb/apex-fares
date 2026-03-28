"use client";

import { useSearchStore } from "@/store/searchStore";
import { X, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatPrice } from "@/lib/utils/currency";
import { formatDurationMinutes } from "@/lib/utils/dates";
import type { NormalizedFlightOffer } from "@/types";
import { cn } from "@/lib/utils/cn";

interface FilterSidebarProps {
  offers: NormalizedFlightOffer[];
  currency: string;
}

export function FilterSidebar({ offers, currency }: FilterSidebarProps) {
  const { filters, setFilter, resetFilters, filtersOpen, setFiltersOpen } =
    useSearchStore();

  const maxOfferPrice = Math.max(...offers.map((o) => o.totalPrice), 0);
  const maxOfferDuration = Math.max(...offers.map((o) => o.totalDuration), 0);

  const allAirlines = Array.from(
    new Map(
      offers.flatMap((o) =>
        o.segments.map((s) => [s.airlineCode, s.airlineName])
      )
    ).entries()
  ).sort((a, b) => a[1].localeCompare(b[1]));

  const content = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" />
          <span className="font-semibold">Filters</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="h-7 text-xs text-muted-foreground"
        >
          Reset all
        </Button>
      </div>

      {/* Stops */}
      <FilterSection title="Stops">
        {[
          { label: "Non-stop", value: 0 },
          { label: "1 stop", value: 1 },
          { label: "2+ stops", value: 2 },
        ].map(({ label, value }) => {
          const checked = filters.stops.includes(value);
          return (
            <FilterCheckbox
              key={value}
              id={`stops-${value}`}
              label={label}
              checked={checked}
              onCheckedChange={(c) => {
                setFilter(
                  "stops",
                  c
                    ? [...filters.stops, value]
                    : filters.stops.filter((s) => s !== value)
                );
              }}
            />
          );
        })}
      </FilterSection>

      <Separator />

      {/* Max price */}
      <FilterSection title="Max price">
        <div className="space-y-3">
          <Slider
            min={0}
            max={maxOfferPrice}
            step={50}
            value={[filters.maxPrice ?? maxOfferPrice]}
            onValueChange={([v]) => {
              setFilter(
                "maxPrice",
                v === maxOfferPrice ? null : (v ?? null)
              );
            }}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{formatPrice(0, currency)}</span>
            <span className="font-medium text-foreground">
              {filters.maxPrice !== null
                ? formatPrice(filters.maxPrice, currency)
                : "Any"}
            </span>
            <span>{formatPrice(maxOfferPrice, currency)}</span>
          </div>
        </div>
      </FilterSection>

      <Separator />

      {/* Max duration */}
      <FilterSection title="Max duration">
        <div className="space-y-3">
          <Slider
            min={60}
            max={maxOfferDuration}
            step={30}
            value={[filters.maxDuration ?? maxOfferDuration]}
            onValueChange={([v]) => {
              setFilter(
                "maxDuration",
                v === maxOfferDuration ? null : (v ?? null)
              );
            }}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>1h</span>
            <span className="font-medium text-foreground">
              {filters.maxDuration !== null
                ? formatDurationMinutes(filters.maxDuration)
                : "Any"}
            </span>
            <span>{formatDurationMinutes(maxOfferDuration)}</span>
          </div>
        </div>
      </FilterSection>

      <Separator />

      {/* Fare features */}
      <FilterSection title="Fare features">
        <FilterCheckbox
          id="refundable"
          label="Refundable only"
          checked={filters.refundableOnly}
          onCheckedChange={(c) => setFilter("refundableOnly", !!c)}
        />
        <FilterCheckbox
          id="baggage"
          label="Baggage included"
          checked={filters.baggageOnly}
          onCheckedChange={(c) => setFilter("baggageOnly", !!c)}
        />
        <FilterCheckbox
          id="direct"
          label="Direct flights only"
          checked={filters.directOnly}
          onCheckedChange={(c) => setFilter("directOnly", !!c)}
        />
      </FilterSection>

      {allAirlines.length > 0 && (
        <>
          <Separator />
          <FilterSection title="Airlines">
            {allAirlines.map(([code, name]) => {
              const checked = filters.airlines.includes(code);
              return (
                <FilterCheckbox
                  key={code}
                  id={`airline-${code}`}
                  label={name}
                  badge={code}
                  checked={checked}
                  onCheckedChange={(c) => {
                    setFilter(
                      "airlines",
                      c
                        ? [...filters.airlines, code]
                        : filters.airlines.filter((a) => a !== code)
                    );
                  }}
                />
              );
            })}
          </FilterSection>
        </>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{content}</aside>

      {/* Mobile sheet */}
      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="left" className="w-80 overflow-y-auto">
          <SheetHeader className="sr-only">
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="pt-4">{content}</div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function FilterSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function FilterCheckbox({
  id,
  label,
  badge,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  badge?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(!!v)}
      />
      <Label
        htmlFor={id}
        className={cn(
          "flex flex-1 cursor-pointer items-center gap-2 text-sm",
          !checked && "text-muted-foreground"
        )}
      >
        {label}
        {badge && (
          <span className="ml-auto rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
            {badge}
          </span>
        )}
      </Label>
    </div>
  );
}
