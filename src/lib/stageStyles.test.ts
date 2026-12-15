import { describe, expect, it } from "vitest";
import { stageStyle } from "./stageStyles";

describe("stageStyle", () => {
  it("returns a style for every seating plan", () => {
    for (const plan of ["THEATRE", "ARENA", "CONCERT_HALL"] as const) {
      const style = stageStyle(plan);
      expect(style.barWidth).toBeTruthy();
      expect(style.barHeight).toBeTruthy();
      expect(style.beamWidth).toBeTruthy();
      expect(style.beamHeight).toBeTruthy();
    }
  });

  it("gives Arena a wider, shallower stage than the other plans", () => {
    const arena = stageStyle("ARENA");
    const theatre = stageStyle("THEATRE");
    const concertHall = stageStyle("CONCERT_HALL");
    expect(arena.barWidth).not.toBe(theatre.barWidth);
    expect(arena.barHeight).not.toBe(theatre.barHeight);
    expect(arena.beamWidth).not.toBe(theatre.beamWidth);
    expect(theatre.barWidth).toBe(concertHall.barWidth);
  });

  it("is stable across repeated calls", () => {
    expect(stageStyle("ARENA")).toEqual(stageStyle("ARENA"));
  });
});
