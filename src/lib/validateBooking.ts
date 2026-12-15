import type { FieldErrors, ParseResult } from "./validateEvent";

export const MAX_SEATS_PER_BOOKING = 8;

export interface BookingInputData {
  name: string;
  email: string;
  seatIds: string[];
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseName(value: unknown, errors: FieldErrors): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.name = "Name is required";
    return null;
  }
  if (value.trim().length > 100) {
    errors.name = "Name must be at most 100 characters";
    return null;
  }
  return value.trim();
}

function parseEmail(value: unknown, errors: FieldErrors): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    errors.email = "Email is required";
    return null;
  }
  if (!EMAIL_PATTERN.test(value.trim())) {
    errors.email = "Email must be a valid email address";
    return null;
  }
  return value.trim().toLowerCase();
}

function parseSeatIds(value: unknown, errors: FieldErrors): string[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    errors.seatIds = "At least one seat must be selected";
    return null;
  }
  if (value.length > MAX_SEATS_PER_BOOKING) {
    errors.seatIds = `At most ${MAX_SEATS_PER_BOOKING} seats can be booked at once`;
    return null;
  }
  if (value.some((id) => typeof id !== "string" || id.trim().length === 0)) {
    errors.seatIds = "seatIds must be an array of seat ids";
    return null;
  }
  const ids = value as string[];
  if (new Set(ids).size !== ids.length) {
    errors.seatIds = "seatIds must not contain duplicates";
    return null;
  }
  return ids;
}

export function parseBookingInput(body: unknown): ParseResult<BookingInputData> {
  const errors: FieldErrors = {};
  if (typeof body !== "object" || body === null) {
    return { ok: false, errors: { body: "Request body must be a JSON object" } };
  }
  const record = body as Record<string, unknown>;
  const name = parseName(record.name, errors);
  const email = parseEmail(record.email, errors);
  const seatIds = parseSeatIds(record.seatIds, errors);
  if (name === null || email === null || seatIds === null) {
    return { ok: false, errors };
  }
  return { ok: true, data: { name, email, seatIds } };
}

export function parseBookingSeatsInput(body: unknown): ParseResult<Pick<BookingInputData, "seatIds">> {
  const errors: FieldErrors = {};
  if (typeof body !== "object" || body === null) {
    return { ok: false, errors: { body: "Request body must be a JSON object" } };
  }
  const record = body as Record<string, unknown>;
  const seatIds = parseSeatIds(record.seatIds, errors);
  if (seatIds === null) {
    return { ok: false, errors };
  }
  return { ok: true, data: { seatIds } };
}
