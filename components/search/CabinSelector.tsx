"use client";

import { cn } from "@/lib/utils/cn";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CABIN_OPTIONS } from "@/types";
import type { CabinClass } from "@/types";

interface CabinSelectorProps {
  value: CabinClass;
  onChange: (cabin: CabinClass) => void;
  compact?: boolean;
  id?: string;
}

export function CabinSelector({
  value,
  onChange,
  compact = false,
  id,
}: CabinSelectorProps) {
  const selected = CABIN_OPTIONS.find((o) => o.value === value);

  return (
    <Select value={value} onValueChange={(v) => onChange(v as CabinClass)}>
      <SelectTrigger
        id={id}
        className={cn("w-full", compact && "h-9 text-sm")}
      >
        <SelectValue placeholder="Cabin class">
          {selected && (
            <span className="flex items-center gap-2">
              <CabinDot cabin={value} />
              {compact ? selected.label : selected.label}
            </span>
          )}
        </SelectValue>
      </SelectTrigger>

      <SelectContent>
        {CABIN_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            <div className="flex items-center gap-3 py-0.5">
              <CabinDot cabin={option.value} />
              <div>
                <p className="font-medium">{option.label}</p>
                {!compact && (
                  <p className="text-xs text-muted-foreground">
                    {option.description}
                  </p>
                )}
              </div>
              {option.featured && (
                <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
                  Popular
                </span>
              )}
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const CABIN_COLORS: Record<CabinClass, string> = {
  FIRST: "bg-amber-500",
  BUSINESS: "bg-blue-500",
  PREMIUM_ECONOMY: "bg-violet-500",
  ECONOMY: "bg-slate-400",
};

function CabinDot({ cabin }: { cabin: CabinClass }) {
  return (
    <span
      className={cn("h-2 w-2 rounded-full", CABIN_COLORS[cabin])}
      aria-hidden
    />
  );
}
