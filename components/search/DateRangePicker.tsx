"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils/cn";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

interface DateRangePickerProps {
  departureDate: string;    // ISO string YYYY-MM-DD
  returnDate?: string;
  tripType: "ONE_WAY" | "ROUND_TRIP" | "MULTI_CITY";
  onDepartureDateChange: (date: string) => void;
  onReturnDateChange: (date: string | undefined) => void;
  minDate?: Date;
}

// react-day-picker v9 classNames (keys changed from v8)
const DAY_PICKER_CLASS_NAMES = {
  // Layout
  months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0 p-3",
  month: "space-y-4",
  month_caption: "flex justify-center pt-1 relative items-center",
  caption_label: "text-sm font-medium",
  // Navigation
  nav: "space-x-1 flex items-center",
  button_previous:
    "absolute left-1 h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 border rounded-md inline-flex items-center justify-center",
  button_next:
    "absolute right-1 h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 border rounded-md inline-flex items-center justify-center",
  // Grid
  month_grid: "w-full border-collapse space-y-1",
  weekdays: "flex",
  weekday: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
  week: "flex w-full mt-2",
  day: "h-9 w-9 text-center text-sm p-0 relative focus-within:relative focus-within:z-20",
  day_button:
    "h-9 w-9 p-0 font-normal rounded-md hover:bg-accent hover:text-accent-foreground aria-selected:opacity-100 inline-flex items-center justify-center",
  // Day states (v9 uses plain names, not day_* prefixed)
  selected:
    "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground rounded-md",
  today: "bg-accent text-accent-foreground",
  outside: "opacity-30",
  disabled: "opacity-30 cursor-not-allowed",
  // Range states
  range_middle:
    "aria-selected:bg-accent aria-selected:text-accent-foreground rounded-none",
  range_start:
    "bg-primary text-primary-foreground rounded-l-md rounded-r-none",
  range_end:
    "bg-primary text-primary-foreground rounded-r-md rounded-l-none",
  hidden: "invisible",
};

export function DateRangePicker({
  departureDate,
  returnDate,
  tripType,
  onDepartureDateChange,
  onReturnDateChange,
  minDate = new Date(),
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);

  const departure = departureDate ? new Date(departureDate) : undefined;
  const returnD = returnDate ? new Date(returnDate) : undefined;

  const handleDaySelect = (day: Date | undefined) => {
    if (!day) return;
    const iso = format(day, "yyyy-MM-dd");

    if (tripType === "ONE_WAY") {
      onDepartureDateChange(iso);
      setOpen(false);
      return;
    }

    // Round trip selection: first click = departure, second = return
    if (!departure || (departure && returnD)) {
      // Reset: start new selection
      onDepartureDateChange(iso);
      onReturnDateChange(undefined);
    } else {
      // Have departure but no return
      if (day < departure) {
        // Clicked before departure → swap
        onReturnDateChange(format(departure, "yyyy-MM-dd"));
        onDepartureDateChange(iso);
      } else {
        onReturnDateChange(iso);
        setOpen(false);
      }
    }
  };

  const label = () => {
    if (tripType === "ONE_WAY") {
      return departure ? format(departure, "EEE, MMM d") : "Departure";
    }
    if (departure && returnD) {
      return `${format(departure, "MMM d")} — ${format(returnD, "MMM d")}`;
    }
    if (departure) return `${format(departure, "MMM d")} — Return?`;
    return "Departure — Return";
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-start gap-2 font-normal",
            !departure && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{label()}</span>
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        {tripType === "ROUND_TRIP" ? (
          <DayPicker
            mode="range"
            selected={departure && returnD ? { from: departure, to: returnD } : departure ? { from: departure } : undefined}
            onSelect={(range) => handleDaySelect(range?.from ?? range?.to)}
            disabled={{ before: minDate }}
            numberOfMonths={2}
            showOutsideDays={false}
            classNames={DAY_PICKER_CLASS_NAMES}
          />
        ) : (
          <DayPicker
            mode="single"
            selected={departure}
            onSelect={handleDaySelect}
            disabled={{ before: minDate }}
            numberOfMonths={1}
            showOutsideDays={false}
            classNames={DAY_PICKER_CLASS_NAMES}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
