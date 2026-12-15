import { describe, expect, it } from "vitest";
import { formatEventDateTime, formatEventPartsKey } from "./format";

const ISO = "2027-03-03T19:30:00.000Z";

describe("formatEventDateTime", () => {
  it("formats a fixed timezone consistently for the same instant", () => {
    const utc = formatEventDateTime(ISO, "UTC");
    const kolkata = formatEventDateTime(ISO, "Asia/Kolkata");
    const losAngeles = formatEventDateTime(ISO, "America/Los_Angeles");
    expect(utc).toContain("UTC");
    expect(utc).toMatch(/Mar 3, 2027/);
    expect(kolkata).toMatch(/Mar 4, 2027/);
    expect(losAngeles).toMatch(/Mar 3, 2027/);
    expect(new Set([utc, kolkata, losAngeles]).size).toBe(3);
  });

  it("formats in UTC as a stable fallback", () => {
    expect(formatEventDateTime(ISO, "UTC")).toBe(
      formatEventDateTime(ISO, "UTC"),
    );
  });

  it("returns the raw string for invalid input", () => {
    expect(formatEventDateTime("not-a-date", "UTC")).toBe("not-a-date");
  });
});

describe("useSyncExternalStore snapshots", () => {
  it("formatEventDateTime returns an identical primitive on repeated calls", () => {
    const first = formatEventDateTime(ISO);
    const second = formatEventDateTime(ISO);
    expect(Object.is(first, second)).toBe(true);
    expect(typeof first).toBe("string");
  });

  it("formatEventPartsKey returns an identical primitive on repeated calls", () => {
    const first = formatEventPartsKey(ISO);
    const second = formatEventPartsKey(ISO);
    expect(Object.is(first, second)).toBe(true);
    expect(typeof first).toBe("string");
  });

  it("formatEventPartsKey is stable across timezones for the same call signature", () => {
    expect(Object.is(formatEventPartsKey(ISO, "UTC"), formatEventPartsKey(ISO, "UTC"))).toBe(
      true,
    );
    expect(formatEventPartsKey(ISO, "UTC")).toMatch(/\|03\|/);
    expect(formatEventPartsKey(ISO, "Asia/Kolkata")).toMatch(/\|04\|/);
  });

  it("formatEventPartsKey passes through invalid input without throwing", () => {
    expect(formatEventPartsKey("not-a-date")).toBe("not-a-date|not-a-date|not-a-date|not-a-date");
  });
});
