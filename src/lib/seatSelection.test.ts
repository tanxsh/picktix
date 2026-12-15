import { describe, expect, it } from "vitest";
import { reconcileSelection } from "./seatSelection";
import type { SeatJson } from "./eventApi";

function seat(id: string, taken: boolean): SeatJson {
  return { id, rowLabel: "A", number: 1, tierId: "tier-1", taken };
}

const MAP: SeatJson[] = [
  seat("s1", false),
  seat("s2", true),
  seat("s3", false),
  seat("s4", true),
];

describe("reconcileSelection", () => {
  it("keeps selections that are still available", () => {
    expect(reconcileSelection(["s1", "s3"], MAP)).toEqual(["s1", "s3"]);
  });

  it("drops seats that were just taken", () => {
    expect(reconcileSelection(["s1", "s2"], MAP)).toEqual(["s1"]);
  });

  it("drops seats that no longer exist in the fresh data", () => {
    expect(reconcileSelection(["s1", "gone"], MAP)).toEqual(["s1"]);
  });

  it("preserves the original selection order", () => {
    expect(reconcileSelection(["s3", "s1"], MAP)).toEqual(["s3", "s1"]);
  });

  it("handles empty selections and maps", () => {
    expect(reconcileSelection([], MAP)).toEqual([]);
    expect(reconcileSelection(["s1"], [])).toEqual([]);
  });

  it("keeps a booking's own seats even though they are marked taken", () => {
    const own = new Set(["s2", "s4"]);
    expect(reconcileSelection(["s1", "s2", "s4"], MAP, own)).toEqual(["s1", "s2", "s4"]);
  });

  it("still removes other people's taken seats when own ids are given", () => {
    const own = new Set(["s2"]);
    expect(reconcileSelection(["s2", "s4"], MAP, own)).toEqual(["s2"]);
  });

  it("keeps own seats that stay taken after a conflict refresh", () => {
    const own = new Set(["s2"]);
    const conflictedMap = [seat("s2", true), seat("s3", true), seat("s5", false)];
    expect(reconcileSelection(["s2", "s3"], conflictedMap, own)).toEqual(["s2"]);
  });

  it("drops taken seats when no own ids are passed (checkout behaviour)", () => {
    expect(reconcileSelection(["s2", "s4"], MAP)).toEqual([]);
  });
});
