import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleCreateBooking,
  handleGetBooking,
  handleGetEventSeats,
} from "./bookingRequest";
import { createBooking, getBookingByCode, getEventSeats, normalizeBookingCode } from "./bookingStore";
import type { BookingJson, EventSeatsJson } from "./eventApi";

vi.mock("./bookingStore", () => ({
  getEventSeats: vi.fn(),
  createBooking: vi.fn(),
  getBookingByCode: vi.fn(),
  normalizeBookingCode: (code: string) => code.trim().toUpperCase(),
}));

const mocked = vi.mocked({
  getEventSeats,
  createBooking,
  getBookingByCode,
});

const SAMPLE_SEATS: EventSeatsJson = {
  id: "event-1",
  title: "The Annual Spring Musical",
  venue: "Mayer Theater",
  date: "2027-03-03T19:30:00.000Z",
  seatingPlan: "THEATRE",
  tiers: [
    { id: "tier-1", name: "VIP", priceCents: 8500, seatCount: 16, seatsSold: 2 },
    { id: "tier-2", name: "Premium", priceCents: 5500, seatCount: 48, seatsSold: 0 },
    { id: "tier-3", name: "Standard", priceCents: 3000, seatCount: 96, seatsSold: 0 },
  ],
  seats: [
    { id: "seat-1", rowLabel: "A", number: 1, tierId: "tier-1", taken: false },
    { id: "seat-2", rowLabel: "A", number: 2, tierId: "tier-1", taken: true },
  ],
};

const SAMPLE_BOOKING: BookingJson = {
  code: "PT-ABCD1234",
  name: "Ava Martinez",
  email: "ava.martinez@example.com",
  totalCents: 14000,
  event: { title: "The Annual Spring Musical", venue: "Mayer Theater", date: "2027-03-03T19:30:00.000Z" },
  tiers: [{ name: "VIP", priceCents: 8500, seats: [{ rowLabel: "A", number: 1 }] }],
};

function postRequest(eventId: string, body: unknown): Request {
  return new Request(`http://localhost/api/events/${eventId}/bookings`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const VALID_BODY = { name: "Ava Martinez", email: "ava@example.com", seatIds: ["seat-1"] };

let logSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.clearAllMocks();
  logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("handleGetEventSeats", () => {
  it("returns 200 with tiers and seats, never buyer details", async () => {
    mocked.getEventSeats.mockResolvedValue(SAMPLE_SEATS);
    const response = await handleGetEventSeats("event-1");
    expect(response.status).toBe(200);
    const data = (await response.json()) as EventSeatsJson;
    expect(data.tiers).toHaveLength(3);
    expect(data.seats[0]).toEqual({
      id: "seat-1",
      rowLabel: "A",
      number: 1,
      tierId: "tier-1",
      taken: false,
    });
    expect(JSON.stringify(data)).not.toContain("email");
    expect(logSpy).toHaveBeenCalledWith("GET /api/events/event-1/seats 200");
  });

  it("returns 404 for an unknown event", async () => {
    mocked.getEventSeats.mockResolvedValue(null);
    const response = await handleGetEventSeats("missing");
    expect(response.status).toBe(404);
  });

  it("returns 500 when the store fails", async () => {
    mocked.getEventSeats.mockRejectedValue(new Error("database down"));
    const response = await handleGetEventSeats("event-1");
    expect(response.status).toBe(500);
    expect(logSpy).toHaveBeenCalledWith("GET /api/events/event-1/seats 500");
  });
});

describe("handleCreateBooking", () => {
  it("creates a booking and returns 201", async () => {
    mocked.createBooking.mockResolvedValue({ status: "created", booking: SAMPLE_BOOKING });
    const response = await handleCreateBooking(postRequest("event-1", VALID_BODY), "event-1");
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(SAMPLE_BOOKING);
    expect(mocked.createBooking).toHaveBeenCalledWith("event-1", {
      name: "Ava Martinez",
      email: "ava@example.com",
      seatIds: ["seat-1"],
    });
    expect(logSpy).toHaveBeenCalledWith("POST /api/events/event-1/bookings 201");
  });

  it("returns 400 with field errors and never calls the store write", async () => {
    const response = await handleCreateBooking(
      postRequest("event-1", { name: "", email: "bad", seatIds: [] }),
      "event-1",
    );
    expect(response.status).toBe(400);
    const data = (await response.json()) as { errors: Record<string, string> };
    expect(data.errors.name).toBeDefined();
    expect(data.errors.email).toBeDefined();
    expect(data.errors.seatIds).toBeDefined();
    expect(mocked.createBooking).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid JSON without calling the store", async () => {
    const response = await handleCreateBooking(postRequest("event-1", "{bad"), "event-1");
    expect(response.status).toBe(400);
    expect(mocked.createBooking).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown event", async () => {
    mocked.createBooking.mockResolvedValue({ status: "event-not-found" });
    const response = await handleCreateBooking(postRequest("missing", VALID_BODY), "missing");
    expect(response.status).toBe(404);
  });

  it("returns 400 when a seat does not belong to the event", async () => {
    mocked.createBooking.mockResolvedValue({ status: "seats-invalid" });
    const response = await handleCreateBooking(postRequest("event-1", VALID_BODY), "event-1");
    expect(response.status).toBe(400);
    const data = (await response.json()) as { errors: Record<string, string> };
    expect(data.errors.seatIds).toContain("belong");
  });

  it("returns 409 with taken seat ids on a race", async () => {
    mocked.createBooking.mockResolvedValue({
      status: "seats-taken",
      takenSeatIds: ["seat-1", "seat-2"],
    });
    const response = await handleCreateBooking(postRequest("event-1", VALID_BODY), "event-1");
    expect(response.status).toBe(409);
    const data = (await response.json()) as { error: string; takenSeatIds: string[] };
    expect(data.error).toBe("Some seats were just taken");
    expect(data.takenSeatIds).toEqual(["seat-1", "seat-2"]);
  });
});

describe("normalizeBookingCode", () => {
  it("trims and upper-cases codes", () => {
    expect(normalizeBookingCode("  pt-abcd1234 ")).toBe("PT-ABCD1234");
    expect(normalizeBookingCode("pt-Cf38be55")).toBe("PT-CF38BE55");
  });
});

describe("handleGetBooking", () => {
  it("returns 200 with the booking", async () => {
    mocked.getBookingByCode.mockResolvedValue(SAMPLE_BOOKING);
    const response = await handleGetBooking("PT-ABCD1234");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(SAMPLE_BOOKING);
    expect(logSpy).toHaveBeenCalledWith("GET /api/bookings/PT-ABCD1234 200");
  });

  it("returns 404 for an unknown code", async () => {
    mocked.getBookingByCode.mockResolvedValue(null);
    const response = await handleGetBooking("PT-UNKNOWN");
    expect(response.status).toBe(404);
  });

  it("returns 500 when the store fails", async () => {
    mocked.getBookingByCode.mockRejectedValue(new Error("database down"));
    const response = await handleGetBooking("PT-ABCD1234");
    expect(response.status).toBe(500);
  });
});
