export function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100,
  );
}

export function formatEventDateTime(iso: string, timeZone?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    ...(timeZone === undefined ? {} : { timeZoneName: "short" }),
  }).format(date);
}

export interface EventDateParts {
  weekday: string;
  day: string;
  month: string;
  time: string;
}

export function formatEventParts(iso: string, timeZone?: string): EventDateParts {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { weekday: iso, day: iso, month: iso, time: iso };
  }
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(date);
  return {
    weekday: format({ weekday: "short" }),
    day: format({ day: "2-digit" }),
    month: format({ month: "short" }),
    time: format({ hour: "numeric", minute: "2-digit" }),
  };
}

export function formatEventPartsKey(iso: string, timeZone?: string): string {
  const parts = formatEventParts(iso, timeZone);
  return `${parts.weekday}|${parts.day}|${parts.month}|${parts.time}`;
}

export function toDateTimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(value: string): string {
  if (value.trim().length === 0) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString();
}

export function centsToDollarInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function dollarsToCents(value: string): number | null {
  if (value.trim().length === 0) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.round(parsed * 100);
}
