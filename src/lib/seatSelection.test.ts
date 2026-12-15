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
  seat("s4", false),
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
    expect(reconcileSelection(["s4", "s1"], MAP)).toEqual(["s4", "s1"]);
  });

  it("handles empty selections and maps", () => {
    expect(reconcileSelection([], MAP)).toEqual([]);
    expect(reconcileSelection(["s1"], [])).toEqual([]);
  });
});
