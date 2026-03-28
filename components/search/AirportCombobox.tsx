"use client";

import { useState, useCallback, useRef } from "react";
import { Check, ChevronsUpDown, Loader2, MapPin } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AirportApiResponse } from "@/types";

type Airport = AirportApiResponse["airports"][number];

interface AirportComboboxProps {
  value: string;          // IATA code
  label: string;          // Display label, e.g. "New York (JFK)"
  onSelect: (code: string, label: string) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
}

export function AirportCombobox({
  value,
  label,
  onSelect,
  placeholder = "Search airports…",
  disabled = false,
  id,
}: AirportComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Airport[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchAirports = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/airports?q=${encodeURIComponent(q)}&limit=8`
      );
      if (!res.ok) throw new Error("fetch failed");
      const data: AirportApiResponse = await res.json();
      setResults(data.airports);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const q = e.target.value;
      setQuery(q);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => fetchAirports(q), 250);
    },
    [fetchAirports]
  );

  const handleSelect = (airport: Airport) => {
    onSelect(
      airport.iataCode,
      `${airport.city} (${airport.iataCode})`
    );
    setOpen(false);
    setQuery("");
    setResults([]);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "w-full justify-between text-left font-normal",
            !label && "text-muted-foreground"
          )}
        >
          <span className="flex items-center gap-2 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{label || placeholder}</span>
          </span>
          <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-80 p-0" align="start" sideOffset={4}>
        <div className="flex items-center border-b px-3">
          <Input
            autoFocus
            placeholder={placeholder}
            value={query}
            onChange={handleInput}
            className="h-10 border-0 shadow-none focus-visible:ring-0"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>

        <div className="max-h-60 overflow-y-auto py-1">
          {results.length === 0 && !loading && query.length > 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No airports found for &ldquo;{query}&rdquo;
            </p>
          )}
          {results.length === 0 && query.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Type to search airports
            </p>
          )}
          {results.map((airport) => {
            const isSelected = airport.iataCode === value;
            return (
              <button
                key={airport.iataCode}
                type="button"
                onClick={() => handleSelect(airport)}
                className={cn(
                  "flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent",
                  isSelected && "bg-accent"
                )}
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold">
                  {airport.iataCode}
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="truncate font-medium">{airport.city}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {airport.name} · {airport.country}
                  </p>
                </div>
                {isSelected && (
                  <Check className="ml-auto h-4 w-4 text-primary" />
                )}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
