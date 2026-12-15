import { describe, expect, it } from "vitest";
import { concertCurveOffset, concertRowMaxLift } from "./seatCurve";

describe("concertCurveOffset", () => {
  it("is zero at the centre of the row", () => {
    expect(concertCurveOffset(5, 11)).toBeCloseTo(0);
    const centrePair = [
      concertCurveOffset(9, 20),
      concertCurveOffset(10, 20),
    ];
    expect(centrePair[0]).toBeCloseTo(centrePair[1]);
    for (let i = 0; i < 20; i += 1) {
      expect(Math.abs(concertCurveOffset(i, 20))).toBeGreaterThanOrEqual(
        Math.abs(centrePair[0]),
      );
    }
  });

  it("is symmetric around the centre", () => {
    for (const seats of [6, 12, 20]) {
      for (let i = 0; i < seats; i += 1) {
        expect(concertCurveOffset(i, seats)).toBeCloseTo(
          concertCurveOffset(seats - 1 - i, seats),
        );
      }
    }
  });

  it("only lifts seats up and grows toward the edges", () => {
    for (const seats of [6, 12, 20]) {
      for (let i = 0; i < seats; i += 1) {
        expect(concertCurveOffset(i, seats)).toBeLessThanOrEqual(0);
      }
      const centre = Math.floor(seats / 2);
      expect(
        Math.abs(concertCurveOffset(0, seats)),
      ).toBeGreaterThanOrEqual(Math.abs(concertCurveOffset(centre, seats)));
    }
  });

  it("measures the max lift at the row edges", () => {
    expect(concertRowMaxLift(20)).toBeCloseTo(-concertCurveOffset(0, 20));
    expect(concertRowMaxLift(20)).toBeGreaterThan(concertRowMaxLift(6));
    expect(concertRowMaxLift(1)).toBe(0);
  });
});
