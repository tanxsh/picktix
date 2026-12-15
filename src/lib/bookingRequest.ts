import {
  cancelBooking,
  createBooking,
  getBookingByCode,
  getEventSeats,
  updateBookingSeats,
} from "./bookingStore";
import {
  parseBookingInput,
  parseBookingSeatsInput,
} from "./validateBooking";
import type { FieldErrors } from "./validateEvent";

function log(method: string, path: string, status: number): void {
  console.log(`${method} ${path} ${status}`);
}

function json(data: unknown, status: number, method: string, path: string): Response {
  log(method, path, status);
  return Response.json(data, { status });
}

function serverError(method: string, path: string, cause: unknown): Response {
  console.error(`Database error on ${method} ${path}:`, cause);
  return json({ error: "Internal server error" }, 500, method, path);
}

async function readJsonBody(
  request: Request,
): Promise<{ ok: true; body: unknown } | { ok: false; errors: FieldErrors }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false, errors: { body: "Request body must be valid JSON" } };
  }
}

export async function handleGetEventSeats(eventId: string): Promise<Response> {
  const path = `/api/events/${eventId}/seats`;
  try {
    const seats = await getEventSeats(eventId);
    if (!seats) {
      return json({ error: "Event not found" }, 404, "GET", path);
    }
    return json(seats, 200, "GET", path);
  } catch (cause) {
    return serverError("GET", path, cause);
  }
}

export async function handleCreateBooking(request: Request, eventId: string): Promise<Response> {
  const path = `/api/events/${eventId}/bookings`;
  const parsedBody = await readJsonBody(request);
  const parsed = parsedBody.ok
    ? parseBookingInput(parsedBody.body)
    : { ok: false as const, errors: parsedBody.errors };
  if (!parsed.ok) {
    return json({ error: "Validation failed", errors: parsed.errors }, 400, "POST", path);
  }
  try {
    const result = await createBooking(eventId, parsed.data);
    if (result.status === "created") {
      return json(result.booking, 201, "POST", path);
    }
    if (result.status === "event-not-found") {
      return json({ error: "Event not found" }, 404, "POST", path);
    }
    if (result.status === "seats-invalid") {
      return json(
        { error: "Validation failed", errors: { seatIds: "Every seat must belong to this event" } },
        400,
        "POST",
        path,
      );
    }
    return json(
      { error: "Some seats were just taken", takenSeatIds: result.takenSeatIds },
      409,
      "POST",
      path,
    );
  } catch (cause) {
    return serverError("POST", path, cause);
  }
}

export async function handleGetBooking(code: string): Promise<Response> {
  const path = `/api/bookings/${code}`;
  try {
    const booking = await getBookingByCode(code);
    if (!booking) {
      return json({ error: "Booking not found" }, 404, "GET", path);
    }
    return json(booking, 200, "GET", path);
  } catch (cause) {
    return serverError("GET", path, cause);
  }
}

export async function handleUpdateBooking(request: Request, code: string): Promise<Response> {
  const path = `/api/bookings/${code}`;
  const parsedBody = await readJsonBody(request);
  const parsed = parsedBody.ok
    ? parseBookingSeatsInput(parsedBody.body)
    : { ok: false as const, errors: parsedBody.errors };
  if (!parsed.ok) {
    return json({ error: "Validation failed", errors: parsed.errors }, 400, "PATCH", path);
  }
  try {
    const result = await updateBookingSeats(code, parsed.data.seatIds);
    if (result.status === "updated") {
      return json(result.booking, 200, "PATCH", path);
    }
    if (result.status === "not-found") {
      return json({ error: "Booking not found" }, 404, "PATCH", path);
    }
    if (result.status === "seats-invalid") {
      return json(
        { error: "Validation failed", errors: { seatIds: "Every seat must belong to this booking's event" } },
        400,
        "PATCH",
        path,
      );
    }
    return json(
      { error: "Some seats were just taken", takenSeatIds: result.takenSeatIds },
      409,
      "PATCH",
      path,
    );
  } catch (cause) {
    return serverError("PATCH", path, cause);
  }
}

export async function handleCancelBooking(code: string): Promise<Response> {
  const path = `/api/bookings/${code}`;
  try {
    const result = await cancelBooking(code);
    if (result.status === "not-found") {
      return json({ error: "Booking not found" }, 404, "DELETE", path);
    }
    return json({ ok: true, code: normalizeCodeForResponse(code) }, 200, "DELETE", path);
  } catch (cause) {
    return serverError("DELETE", path, cause);
  }
}

function normalizeCodeForResponse(code: string): string {
  return code.trim().toUpperCase();
}
