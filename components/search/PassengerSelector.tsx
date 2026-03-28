"use client";

import { useState } from "react";
import { Users, Minus, Plus } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface PassengerCounts {
  adults: number;
  children: number;
  infants: number;
}

interface PassengerSelectorProps {
  value: PassengerCounts;
  onChange: (counts: PassengerCounts) => void;
}

const MIN_ADULTS = 1;
const MAX_TOTAL = 9;

export function PassengerSelector({ value, onChange }: PassengerSelectorProps) {
  const [open, setOpen] = useState(false);
  const total = value.adults + value.children + value.infants;

  const update = (key: keyof PassengerCounts, delta: number) => {
    const next = { ...value, [key]: value[key] + delta };
    // Guard bounds
    if (next.adults < MIN_ADULTS) return;
    if (next[key] < 0) return;
    if (next.adults + next.children + next.infants > MAX_TOTAL) return;
    if (next.infants > next.adults) return; // infants can't exceed adults
    onChange(next);
  };

  const label = () => {
    const parts: string[] = [`${value.adults} adult${value.adults !== 1 ? "s" : ""}`];
    if (value.children > 0)
      parts.push(`${value.children} child${value.children !== 1 ? "ren" : ""}`);
    if (value.infants > 0)
      parts.push(`${value.infants} infant${value.infants !== 1 ? "s" : ""}`);
    return parts.join(", ");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-start gap-2 font-normal"
        >
          <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{label()}</span>
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-72 p-4" align="start">
        <div className="space-y-4">
          <PassengerRow
            label="Adults"
            subtitle="Age 12+"
            count={value.adults}
            onDecrement={() => update("adults", -1)}
            onIncrement={() => update("adults", 1)}
            disableDecrement={value.adults <= MIN_ADULTS}
            disableIncrement={total >= MAX_TOTAL}
          />
          <Separator />
          <PassengerRow
            label="Children"
            subtitle="Age 2–11"
            count={value.children}
            onDecrement={() => update("children", -1)}
            onIncrement={() => update("children", 1)}
            disableDecrement={value.children <= 0}
            disableIncrement={total >= MAX_TOTAL}
          />
          <Separator />
          <PassengerRow
            label="Infants"
            subtitle="Under 2 · on lap"
            count={value.infants}
            onDecrement={() => update("infants", -1)}
            onIncrement={() => update("infants", 1)}
            disableDecrement={value.infants <= 0}
            disableIncrement={total >= MAX_TOTAL || value.infants >= value.adults}
          />
        </div>

        <div className="mt-4 flex justify-end">
          <Button size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function PassengerRow({
  label,
  subtitle,
  count,
  onDecrement,
  onIncrement,
  disableDecrement,
  disableIncrement,
}: {
  label: string;
  subtitle: string;
  count: number;
  onDecrement: () => void;
  onIncrement: () => void;
  disableDecrement: boolean;
  disableIncrement: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onDecrement}
          disabled={disableDecrement}
          aria-label={`Decrease ${label}`}
        >
          <Minus className="h-3 w-3" />
        </Button>
        <span className="w-5 text-center text-sm font-semibold tabular-nums">
          {count}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8"
          onClick={onIncrement}
          disabled={disableIncrement}
          aria-label={`Increase ${label}`}
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
