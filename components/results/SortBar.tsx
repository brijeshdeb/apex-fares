"use client";

import { useSearchStore } from "@/store/searchStore";
import { cn } from "@/lib/utils/cn";
import type { SortOption } from "@/types";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "cheapest", label: "Cheapest" },
  { value: "fastest", label: "Fastest" },
  { value: "best", label: "Best deal" },
];

interface SortBarProps {
  totalCount: number;
  filteredCount: number;
}

export function SortBar({ totalCount, filteredCount }: SortBarProps) {
  const { sortBy, setSortBy, toggleFilters } = useSearchStore();

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border bg-background px-4 py-3">
      <div className="flex items-center gap-2">
        {SORT_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setSortBy(opt.value)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              sortBy === opt.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <p className="hidden text-sm text-muted-foreground sm:block">
          {filteredCount === totalCount
            ? `${totalCount} results`
            : `${filteredCount} of ${totalCount}`}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 lg:hidden"
          onClick={toggleFilters}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
        </Button>
      </div>
    </div>
  );
}
