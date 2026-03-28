/**
 * lib/utils/dates.ts
 *
 * Date formatting and manipulation helpers.
 * Wraps date-fns for consistent display across the app.
 */

import {
  format,
  formatDuration,
  intervalToDuration,
  isToday,
  isTomorrow,
  differenceInMinutes,
  addDays,
  parseISO,
} from "date-fns";

/**
 * Format a Date or ISO string to display time.
 * e.g. "14:35" or "2:35 PM"
 */
export function formatTime(
  date: Date | string,
  style: "24h" | "12h" = "24h"
): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, style === "24h" ? "HH:mm" : "h:mm a");
}

/**
 * Format a Date or ISO string to a short date.
 * e.g. "15 Jun" or "Jun 15"
 */
export function formatShortDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "d MMM");
}

/**
 * Format a Date or ISO string to a full date.
 * e.g. "Saturday, 15 June 2025"
 */
export function formatFullDate(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "EEEE, d MMMM yyyy");
}

/**
 * Format a Date or ISO string to YYYY-MM-DD (for API params).
 */
export function formatISODate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/**
 * Convert total minutes to a human-readable duration string.
 * e.g. 510 → "8h 30m"
 *      90  → "1h 30m"
 *      45  → "45m"
 */
export function formatDurationMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/**
 * Get a natural language label for a departure date.
 * e.g. "Today", "Tomorrow", or "Mon 15 Jun"
 */
export function formatDepartureLabel(date: Date | string): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  if (isToday(d)) return "Today";
  if (isTomorrow(d)) return "Tomorrow";
  return format(d, "EEE d MMM");
}

/**
 * Check if a layover is "overnight" (arrival after 11pm or departure before 6am).
 */
export function isOvernightLayover(arrival: Date, departure: Date): boolean {
  const arrHour = arrival.getUTCHours();
  const depHour = departure.getUTCHours();
  return arrHour >= 23 || depHour <= 5;
}

/**
 * Get the minimum selectable date (today).
 */
export function getMinDepartureDate(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/**
 * Get the maximum selectable date (1 year from today).
 */
export function getMaxDepartureDate(): Date {
  return addDays(new Date(), 365);
}
