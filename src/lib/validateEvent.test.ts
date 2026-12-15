import { describe, expect, it } from "vitest";
import {
  parseCreateEventInput,
  parseUpdateEventInput,
  MAX_PRICE_CENTS,
} from "./validateEvent";

const FUTURE_DATE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const VALID_CREATE = {
  title: "  The Annual Spring Musical  ",
  venue: " Mayer Theater ",
  date: FUTURE_DATE,
  seatingPlan: "THEATRE",
  tierPricesCents: { VIP: 8500, Premium: 5500, Standard: 3000 },
};

describe("parseCreateEventInput", () => {
  it("accepts valid input and trims strings", () => {
    const result = parseCreateEventInput(VALID_CREATE);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.title).toBe("The Annual Spring Musical");
      expect(result.data.venue).toBe("Mayer Theater");
      expect(result.data.date).toEqual(new Date(FUTURE_DATE));
      expect(result.data.seatingPlan).toBe("THEATRE");
      expect(result.data.tierPricesCents).toEqual({
        VIP: 8500,
        Premium: 5500,
        Standard: 3000,
      });
    }
  });

  it("rejects a non-object body", () => {
    expect(parseCreateEventInput("nope")).toEqual({
      ok: false,
      errors: { body: "Request body must be a JSON object" },
    });
    expect(parseCreateEventInput(null).ok).toBe(false);
  });

  it("rejects an empty title", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, title: "   " });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.title).toBe("Event title is required");
  });

  it("rejects a title over 100 characters", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, title: "x".repeat(101) });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.title).toBe("Event title must be at most 100 characters");
    }
  });

  it("accepts a title of exactly 100 characters", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, title: "x".repeat(100) });
    expect(result.ok).toBe(true);
  });

  it("rejects a venue over 100 characters", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, venue: "x".repeat(101) });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.venue).toBe("Event venue must be at most 100 characters");
    }
  });

  it("rejects an empty venue", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, venue: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.venue).toBe("Event venue is required");
  });

  it("rejects a missing date", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, date: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.date).toBe("Event date is required");
  });

  it("rejects an unparseable date", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, date: "not-a-date" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.date).toBe("Event date must be a valid date");
  });

  it("rejects a past date", () => {
    const result = parseCreateEventInput({
      ...VALID_CREATE,
      date: new Date(Date.now() - 1000).toISOString(),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.date).toBe("Event date must be in the future");
  });

  it("rejects an unknown seating plan", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, seatingPlan: "STADIUM" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.seatingPlan).toBe(
        "Seating plan must be Theatre, Arena, Concert hall",
      );
    }
  });

  it("rejects missing prices", () => {
    const result = parseCreateEventInput({
      ...VALID_CREATE,
      tierPricesCents: { VIP: 8500 },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors["tierPricesCents.Premium"]).toContain("required");
      expect(result.errors["tierPricesCents.Standard"]).toContain("required");
    }
  });

  it("rejects negative, non-integer, and oversized prices", () => {
    const result = parseCreateEventInput({
      ...VALID_CREATE,
      tierPricesCents: { VIP: -1, Premium: 10.5, Standard: MAX_PRICE_CENTS + 1 },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors["tierPricesCents.VIP"]).toContain("not be negative");
      expect(result.errors["tierPricesCents.Premium"]).toContain("whole cents");
      expect(result.errors["tierPricesCents.Standard"]).toContain("at most 1000000");
    }
  });

  it("accepts zero and the maximum price", () => {
    const result = parseCreateEventInput({
      ...VALID_CREATE,
      tierPricesCents: { VIP: 0, Premium: MAX_PRICE_CENTS, Standard: 1 },
    });
    expect(result.ok).toBe(true);
  });

  it("rejects a non-object tier price map", () => {
    const result = parseCreateEventInput({ ...VALID_CREATE, tierPricesCents: "cheap" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors["tierPricesCents.VIP"]).toContain("required");
    }
  });
});

describe("parseUpdateEventInput", () => {
  const VALID_UPDATE = {
    title: "New title",
    venue: "New venue",
    date: new Date(Date.now() - 1000).toISOString(),
    tierPricesCents: { VIP: 100, Premium: 200, Standard: 300 },
  };

  it("accepts valid input without a seating plan", () => {
    const result = parseUpdateEventInput(VALID_UPDATE);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.title).toBe("New title");
  });

  it("allows past dates on update", () => {
    const result = parseUpdateEventInput({
      ...VALID_UPDATE,
      date: "2001-01-01T00:00:00.000Z",
    });
    expect(result.ok).toBe(true);
  });

  it("rejects invalid fields like create", () => {
    const result = parseUpdateEventInput({
      ...VALID_UPDATE,
      title: "",
      tierPricesCents: { VIP: 100, Premium: 200, Standard: -5 },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.title).toBe("Event title is required");
      expect(result.errors["tierPricesCents.Standard"]).toContain("not be negative");
    }
  });
});
