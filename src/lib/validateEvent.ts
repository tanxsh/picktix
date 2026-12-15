import { SEAT_TIER_NAMES, SEATING_PLANS, type SeatTierName, type SeatingPlanId } from "./seatingPlans";

export const MAX_PRICE_CENTS = 1_000_000;
export const MAX_TEXT_LENGTH = 100;

const PLAN_LABELS = Object.values(SEATING_PLANS)
  .map((plan) => plan.label)
  .join(", ");

export interface CreateEventInputData {
  title: string;
  venue: string;
  date: Date;
  seatingPlan: SeatingPlanId;
  tierPricesCents: Record<SeatTierName, number>;
}

export interface UpdateEventInputData {
  title: string;
  venue: string;
  date: Date;
  tierPricesCents: Record<SeatTierName, number>;
}

export type FieldErrors = Record<string, string>;

export type ParseResult<T> = { ok: true; data: T } | { ok: false; errors: FieldErrors };

const SEATING_PLAN_IDS: SeatingPlanId[] = ["THEATRE", "ARENA", "CONCERT_HALL"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseDate(value: unknown, errors: FieldErrors, requireFuture: boolean): Date | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.date = "Event date is required";
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    errors.date = "Event date must be a valid date";
    return null;
  }
  if (requireFuture && date.getTime() <= Date.now()) {
    errors.date = "Event date must be in the future";
    return null;
  }
  return date;
}

function parseSeatingPlan(value: unknown, errors: FieldErrors): SeatingPlanId | null {
  if (typeof value !== "string" || !SEATING_PLAN_IDS.includes(value as SeatingPlanId)) {
    errors.seatingPlan = `Seating plan must be ${PLAN_LABELS}`;
    return null;
  }
  return value as SeatingPlanId;
}

function parsePrice(value: unknown, name: SeatTierName, errors: FieldErrors): number | null {
  if (typeof value !== "number" || Number.isNaN(value)) {
    errors[`tierPricesCents.${name}`] = `Price for tier "${name}" is required`;
    return null;
  }
  if (!Number.isInteger(value)) {
    errors[`tierPricesCents.${name}`] = `Price for tier "${name}" must be whole cents`;
    return null;
  }
  if (value < 0) {
    errors[`tierPricesCents.${name}`] = `Price for tier "${name}" must not be negative`;
    return null;
  }
  if (value > MAX_PRICE_CENTS) {
    errors[`tierPricesCents.${name}`] = `Price for tier "${name}" must be at most ${MAX_PRICE_CENTS} cents`;
    return null;
  }
  return value;
}

function parseTitle(value: unknown, errors: FieldErrors): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.title = "Event title is required";
    return null;
  }
  if (value.trim().length > MAX_TEXT_LENGTH) {
    errors.title = `Event title must be at most ${MAX_TEXT_LENGTH} characters`;
    return null;
  }
  return value.trim();
}

function parseVenue(value: unknown, errors: FieldErrors): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.venue = "Event venue is required";
    return null;
  }
  if (value.trim().length > MAX_TEXT_LENGTH) {
    errors.venue = `Event venue must be at most ${MAX_TEXT_LENGTH} characters`;
    return null;
  }
  return value.trim();
}

function parseTierPrices(
  value: unknown,
  errors: FieldErrors,
): Record<SeatTierName, number> | null {
  if (!isRecord(value)) {
    for (const name of SEAT_TIER_NAMES) {
      errors[`tierPricesCents.${name}`] = `Price for tier "${name}" is required`;
    }
    return null;
  }
  let valid = true;
  const prices = {} as Record<SeatTierName, number>;
  for (const name of SEAT_TIER_NAMES) {
    const price = parsePrice(value[name], name, errors);
    if (price === null) {
      valid = false;
    } else {
      prices[name] = price;
    }
  }
  return valid ? prices : null;
}

export function parseCreateEventInput(body: unknown): ParseResult<CreateEventInputData> {
  const errors: FieldErrors = {};
  if (!isRecord(body)) {
    return { ok: false, errors: { body: "Request body must be a JSON object" } };
  }
  const title = parseTitle(body.title, errors);
  const venue = parseVenue(body.venue, errors);
  const date = parseDate(body.date, errors, true);
  const seatingPlan = parseSeatingPlan(body.seatingPlan, errors);
  const tierPricesCents = parseTierPrices(body.tierPricesCents, errors);
  if (
    title === null ||
    venue === null ||
    date === null ||
    seatingPlan === null ||
    tierPricesCents === null
  ) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    data: { title, venue, date, seatingPlan, tierPricesCents },
  };
}

export function parseUpdateEventInput(body: unknown): ParseResult<UpdateEventInputData> {
  const errors: FieldErrors = {};
  if (!isRecord(body)) {
    return { ok: false, errors: { body: "Request body must be a JSON object" } };
  }
  const title = parseTitle(body.title, errors);
  const venue = parseVenue(body.venue, errors);
  const date = parseDate(body.date, errors, false);
  const tierPricesCents = parseTierPrices(body.tierPricesCents, errors);
  if (title === null || venue === null || date === null || tierPricesCents === null) {
    return { ok: false, errors };
  }
  return { ok: true, data: { title, venue, date, tierPricesCents } };
}
