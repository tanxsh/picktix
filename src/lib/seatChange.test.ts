import { describe, expect, it } from "vitest";
import { seatChangePlan } from "./seatChange";

describe("seatChangePlan", () => {
  it("plans no changes when the seats are identical", () => {
    expect(seatChangePlan(["s1", "s2"], ["s1", "s2"])).toEqual({
      release: [],
      claim: [],
    });
  });

  it("releases removed seats and claims added seats", () => {
    expect(seatChangePlan(["s1", "s2", "s3"], ["s2", "s3", "s4"])).toEqual({
      release: ["s1"],
      claim: ["s4"],
    });
  });

  it("releases everything when the new list is empty", () => {
    expect(seatChangePlan(["s1", "s2"], [])).toEqual({
      release: ["s1", "s2"],
      claim: [],
    });
  });

  it("claims everything when starting empty", () => {
    expect(seatChangePlan([], ["s1", "s2"])).toEqual({
      release: [],
      claim: ["s1", "s2"],
    });
  });

  it("preserves the input order of each list", () => {
    expect(seatChangePlan(["a", "b", "c"], ["c", "z", "a"])).toEqual({
      release: ["b"],
      claim: ["z"],
    });
    expect(seatChangePlan(["a", "b", "c"], ["z", "b", "y"])).toEqual({
      release: ["a", "c"],
      claim: ["z", "y"],
    });
  });
});
