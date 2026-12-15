import {
  deleteEvent,
  createEvent,
  getEventById,
  listEvents,
  updateEvent,
} from "./eventStore";
import {
  parseCreateEventInput,
  parseUpdateEventInput,
  type FieldErrors,
} from "./validateEvent";

export const EVENTS_PATH = "/api/events";

function log(method: string, path: string, status: number): void {
  console.log(`${method} ${path} ${status}`);
}

function json(data: unknown, status: number, method: string, path: string): Response {
  log(method, path, status);
  return Response.json(data, { status });
}

function notFound(method: string, path: string): Response {
  return json({ error: "Event not found" }, 404, method, path);
}

function serverError(method: string, path: string, cause: unknown): Response {
  console.error(`Database error on ${method} ${path}:`, cause);
  return json({ error: "Internal server error" }, 500, method, path);
}

async function readJsonBody(request: Request): Promise<{ ok: true; body: unknown } | { ok: false; errors: FieldErrors }> {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false, errors: { body: "Request body must be valid JSON" } };
  }
}

export async function handleListEvents(): Promise<Response> {
  try {
    const events = await listEvents();
    return json(events, 200, "GET", EVENTS_PATH);
  } catch (cause) {
    return serverError("GET", EVENTS_PATH, cause);
  }
}

export async function handleCreateEvent(request: Request): Promise<Response> {
  const parsedBody = await readJsonBody(request);
  const parsed = parsedBody.ok
    ? parseCreateEventInput(parsedBody.body)
    : { ok: false as const, errors: parsedBody.errors };
  if (!parsed.ok) {
    return json({ error: "Validation failed", errors: parsed.errors }, 400, "POST", EVENTS_PATH);
  }
  try {
    const event = await createEvent(parsed.data);
    return json(event, 201, "POST", EVENTS_PATH);
  } catch (cause) {
    return serverError("POST", EVENTS_PATH, cause);
  }
}

export async function handleGetEvent(id: string): Promise<Response> {
  const path = `${EVENTS_PATH}/${id}`;
  try {
    const event = await getEventById(id);
    if (!event) {
      return notFound("GET", path);
    }
    return json(event, 200, "GET", path);
  } catch (cause) {
    return serverError("GET", path, cause);
  }
}

export async function handleUpdateEvent(request: Request, id: string): Promise<Response> {
  const path = `${EVENTS_PATH}/${id}`;
  const parsedBody = await readJsonBody(request);
  const parsed = parsedBody.ok
    ? parseUpdateEventInput(parsedBody.body)
    : { ok: false as const, errors: parsedBody.errors };
  if (!parsed.ok) {
    return json({ error: "Validation failed", errors: parsed.errors }, 400, "PATCH", path);
  }
  try {
    const current = await getEventById(id);
    if (!current) {
      return notFound("PATCH", path);
    }
    const dateChanged = parsed.data.date.getTime() !== current.date.getTime();
    if (dateChanged && parsed.data.date.getTime() <= Date.now()) {
      return json(
        { error: "Validation failed", errors: { date: "Event date must be in the future" } },
        400,
        "PATCH",
        path,
      );
    }
    const event = await updateEvent(id, parsed.data);
    if (!event) {
      return notFound("PATCH", path);
    }
    return json(event, 200, "PATCH", path);
  } catch (cause) {
    return serverError("PATCH", path, cause);
  }
}

export async function handleDeleteEvent(id: string): Promise<Response> {
  const path = `${EVENTS_PATH}/${id}`;
  try {
    const result = await deleteEvent(id);
    if (result.status === "not-found") {
      return notFound("DELETE", path);
    }
    if (result.status === "has-bookings") {
      return json(
        {
          error: `Cannot delete this event: ${result.bookedSeats} seat${result.bookedSeats === 1 ? " is" : "s are"} already booked. Cancel the bookings first.`,
        },
        409,
        "DELETE",
        path,
      );
    }
    return json({ ok: true }, 200, "DELETE", path);
  } catch (cause) {
    return serverError("DELETE", path, cause);
  }
}
