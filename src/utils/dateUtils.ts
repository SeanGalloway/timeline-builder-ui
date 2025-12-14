import { EventDate } from "@/types/timeline";

export function formatYear(year: number): string {
  if (year < 0) {
    return `${Math.abs(year)} BC`;
  }
  return `${year} AD`;
}

export function formatEventDate(date: EventDate): string {
  const yearStr = formatYear(date.year);
  
  if (date.month && date.day) {
    return `${date.month}/${date.day}/${Math.abs(date.year)} ${date.year < 0 ? 'BC' : 'AD'}`;
  }
  if (date.month) {
    return `${date.month}/${Math.abs(date.year)} ${date.year < 0 ? 'BC' : 'AD'}`;
  }
  return yearStr;
}

export function formatDateRange(startDate: EventDate, endDate?: EventDate): string {
  const start = formatEventDate(startDate);
  if (!endDate) return start;
  const end = formatEventDate(endDate);
  return `${start} - ${end}`;
}

export function dateToYear(date: EventDate): number {
  // Convert to decimal year for precise positioning
  let year = date.year;
  if (date.month) {
    year += (date.month - 1) / 12;
    if (date.day) {
      year += (date.day - 1) / 365;
    }
  }
  return year;
}

export function generateId(): string {
  return `event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
