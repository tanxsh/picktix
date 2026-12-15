import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleCreateEvent,
  handleDeleteEvent,
  handleGetEvent,
  handleListEvents,
  handleUpdateEvent,
} from "./eventRequest";
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  updateEvent,
} from "./eventStore";
import type { EventStats } from "./eventStore";

vi.mock("./eventStore", () => ({
  listEvents: vi.fn(),
  getEventById: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
}));

const mocked = vi.mocked({
  listEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
});

const SAMPLE_EVENT: EventStats = {
  id: "event-1",
  title: "The Annual Spring Musical",
  venue: "Mayer Theater",
  date: new Date("2027-03-03T19:30:00.000Z"),
  seatingPlan: "THEATRE",
  tiers: [
    { id: "tier-1", name: "VIP", priceCents: 8500, seatCount: 16, seatsSold: 2 },
    { id: "tier-2", name: "Premium", priceCents: 5500, seatCount: 48, seatsSold: 0 },
    { id: "tier-3", name: "Standard", priceCents: 3000, seatCount: 96, seatsSold: 0 },
  ],
  totalSeats: 160,
  seatsSold: 2,
};

const SAMPLE_EVENT_JSON = {
  ...SAMPLE_EVENT,
  date: "2027-03-03T19:30:00.000Z",
};

const VALID_BODY = {
  title: "Champions Cup Finals",
  venue: "Leavey Center",
  date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  seatingPlan: "ARENA",
  tierPricesCents: { VIP: 12000, Premium: 8000, Standard: 4500 },
};

function postRequest(body: unknown): Request {
  return new Request("http://localhost/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

let logSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.clearAllMocks();
  logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("handleListEvents", () => {
  it("returns 200 with the events and logs METHOD path status", async () => {
    mocked.listEvents.mockResolvedValue([SAMPLE_EVENT]);
    const response = await handleListEvents();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([SAMPLE_EVENT_JSON]);
    expect(logSpy).toHaveBeenCalledWith("GET /api/events 200");
  });

  it("returns 500 when the store fails", async () => {
    mocked.listEvents.mockRejectedValue(new Error("database down"));
    const response = await handleListEvents();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Internal server error" });
    expect(logSpy).toHaveBeenCalledWith("GET /api/events 500");
  });
});

describe("handleCreateEvent", () => {
  it("creates an event and returns 201", async () => {
    mocked.createEvent.mockResolvedValue(SAMPLE_EVENT);
    const response = await handleCreateEvent(postRequest(VALID_BODY));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(SAMPLE_EVENT_JSON);
    expect(mocked.createEvent).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Champions Cup Finals", seatingPlan: "ARENA" }),
    );
  });

  it("returns 400 with field errors and creates nothing", async () => {
    const response = await handleCreateEvent(
      postRequest({ ...VALID_BODY, title: "", tierPricesCents: { ...VALID_BODY.tierPricesCents, VIP: -1 } }),
    );
    expect(response.status).toBe(400);
    const data = (await response.json()) as { errors: Record<string, string> };
    expect(data.errors.title).toBeDefined();
    expect(data.errors["tierPricesCents.VIP"]).toBeDefined();
    expect(mocked.createEvent).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid JSON", async () => {
    const response = await handleCreateEvent(postRequest("{not json"));
    expect(response.status).toBe(400);
    expect(mocked.createEvent).not.toHaveBeenCalled();
  });
});

describe("handleGetEvent", () => {
  it("returns 200 with the event", async () => {
    mocked.getEventById.mockResolvedValue(SAMPLE_EVENT);
    const response = await handleGetEvent("event-1");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(SAMPLE_EVENT_JSON);
  });

  it("rejects moving the date into the past but allows other edits to a past event", async () => {
    mocked.getEventById.mockResolvedValue({ ...SAMPLE_EVENT, date: new Date("2020-01-01T19:00:00.000Z") });
    mocked.updateEvent.mockResolvedValue(SAMPLE_EVENT);
    const send = (date: string) =>
      handleUpdateEvent(
        new Request("http://localhost/api/events/event-1", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            title: "T",
            venue: "V",
            date,
            tierPricesCents: { VIP: 1, Premium: 2, Standard: 3 },
          }),
        }),
        "event-1",
      );
    expect((await send("2021-01-01T19:00:00.000Z")).status).toBe(400);
    expect((await send("2020-01-01T19:00:00.000Z")).status).toBe(200);
  });

  it("returns 404 for an unknown id", async () => {
    mocked.getEventById.mockResolvedValue(null);
    const response = await handleGetEvent("missing");
    expect(response.status).toBe(404);
  });
});

describe("handleUpdateEvent", () => {
  it("updates and returns 200", async () => {
    mocked.getEventById.mockResolvedValue(SAMPLE_EVENT);
    mocked.updateEvent.mockResolvedValue(SAMPLE_EVENT);
    const response = await handleUpdateEvent(
      new Request("http://localhost/api/events/event-1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "New title",
          venue: "New venue",
          date: "2027-03-03T19:30:00.000Z",
          tierPricesCents: { VIP: 100, Premium: 200, Standard: 300 },
        }),
      }),
      "event-1",
    );
    expect(response.status).toBe(200);
    expect(mocked.updateEvent).toHaveBeenCalledWith("event-1", expect.anything());
  });

  it("returns 400 for invalid input and changes nothing", async () => {
    const response = await handleUpdateEvent(
      new Request("http://localhost/api/events/event-1", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "", venue: "", date: "bad", tierPricesCents: {} }),
      }),
      "event-1",
    );
    expect(response.status).toBe(400);
    expect(mocked.updateEvent).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown id", async () => {
    mocked.getEventById.mockResolvedValue(null);
    const response = await handleUpdateEvent(
      new Request("http://localhost/api/events/missing", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: "T",
          venue: "V",
          date: "2027-03-03T19:30:00.000Z",
          tierPricesCents: { VIP: 1, Premium: 2, Standard: 3 },
        }),
      }),
      "missing",
    );
    expect(response.status).toBe(404);
  });
});

describe("handleDeleteEvent", () => {
  it("deletes an event without bookings", async () => {
    mocked.deleteEvent.mockResolvedValue({ status: "deleted" });
    const response = await handleDeleteEvent("event-1");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("returns 409 with a clear message when seats are booked", async () => {
    mocked.deleteEvent.mockResolvedValue({ status: "has-bookings", bookedSeats: 2 });
    const response = await handleDeleteEvent("event-1");
    expect(response.status).toBe(409);
    const data = (await response.json()) as { error: string };
    expect(data.error).toContain("2 seats are already booked");
    expect(data.error).not.toContain("1 seats");
  });

  it("returns 404 for an unknown id", async () => {
    mocked.deleteEvent.mockResolvedValue({ status: "not-found" });
    const response = await handleDeleteEvent("missing");
    expect(response.status).toBe(404);
  });
});
