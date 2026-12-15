import { describe, expect, it } from "vitest";
import {
  parseBookingInput,
  parseBookingSeatsInput,
  MAX_SEATS_PER_BOOKING,
} from "./validateBooking";

const VALID_BODY = {
  name: "Ava Martinez",
  email: "Ava.Martinez@Example.com",
  seatIds: ["seat-1", "seat-2"],
};

describe("parseBookingInput", () => {
  it("accepts valid input, trims the name, lowercases the email", () => {
    const result = parseBookingInput(VALID_BODY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.name).toBe("Ava Martinez");
      expect(result.data.email).toBe("ava.martinez@example.com");
      expect(result.data.seatIds).toEqual(["seat-1", "seat-2"]);
    }
  });

  it("rejects a non-object body", () => {
    expect(parseBookingInput("nope").ok).toBe(false);
    expect(parseBookingInput(null).ok).toBe(false);
  });

  it("rejects a missing or empty name", () => {
    const empty = parseBookingInput({ ...VALID_BODY, name: "  " });
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.errors.name).toBe("Name is required");
    const missing = parseBookingInput({ ...VALID_BODY, name: undefined });
    expect(missing.ok).toBe(false);
  });

  it("rejects a name over 100 characters", () => {
    const result = parseBookingInput({ ...VALID_BODY, name: "x".repeat(101) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.name).toBe("Name must be at most 100 characters");
  });

  it("rejects invalid emails", () => {
    for (const email of ["not-an-email", "a@b", "@example.com", "a b@example.com"]) {
      const result = parseBookingInput({ ...VALID_BODY, email });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.email).toBe("Email must be a valid email address");
    }
  });

  it("rejects an empty email", () => {
    const result = parseBookingInput({ ...VALID_BODY, email: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.email).toBe("Email is required");
  });

  it("rejects seatIds that are not an array or are empty", () => {
    for (const seatIds of [undefined, "seat-1", [], {}]) {
      const result = parseBookingInput({ ...VALID_BODY, seatIds });
      expect(result.ok).toBe(false);
      if (!result.ok && seatIds !== undefined) {
        expect(result.errors.seatIds).toBeDefined();
      }
    }
  });

  it("rejects more than 8 seats", () => {
    const seatIds = Array.from({ length: MAX_SEATS_PER_BOOKING + 1 }, (_, i) => `s${i}`);
    const result = parseBookingInput({ ...VALID_BODY, seatIds });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.seatIds).toBe("At most 8 seats can be booked at once");
    }
  });

  it("accepts exactly 8 seats", () => {
    const seatIds = Array.from({ length: 8 }, (_, i) => `s${i}`);
    const result = parseBookingInput({ ...VALID_BODY, seatIds });
    expect(result.ok).toBe(true);
  });

  it("rejects duplicate seat ids", () => {
    const result = parseBookingInput({ ...VALID_BODY, seatIds: ["s1", "s1"] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.seatIds).toContain("duplicates");
  });

  it("rejects non-string seat ids", () => {
    const result = parseBookingInput({ ...VALID_BODY, seatIds: ["s1", 42] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.seatIds).toBe("seatIds must be an array of seat ids");
  });
});

describe("parseBookingSeatsInput", () => {
  it("accepts a valid seat list", () => {
    const result = parseBookingSeatsInput({ seatIds: ["s1", "s2"] });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.seatIds).toEqual(["s1", "s2"]);
  });

  it("rejects missing, empty, oversized, duplicate, or non-string seat lists", () => {
    for (const body of [
      {},
      { seatIds: [] },
      { seatIds: Array.from({ length: MAX_SEATS_PER_BOOKING + 1 }, (_, i) => `s${i}`) },
      { seatIds: ["s1", "s1"] },
      { seatIds: ["s1", 42] },
    ]) {
      const result = parseBookingSeatsInput(body);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.seatIds).toBeDefined();
    }
    const nonObject = parseBookingSeatsInput("nope");
    expect(nonObject.ok).toBe(false);
    if (!nonObject.ok) expect(nonObject.errors.body).toBeDefined();
  });
});
