import { describe, expect, it } from "vitest";
import {
  expandSeatingPlan,
  rowLabel,
  seatLabel,
  SEATING_PLANS,
  SEAT_TIER_NAMES,
  tierRowSeats,
  type SeatingPlanId,
} from "./seatingPlans";

const PLAN_IDS = Object.keys(SEATING_PLANS) as SeatingPlanId[];

describe("rowLabel", () => {
  it("maps the first 26 row indexes to A-Z", () => {
    expect(rowLabel(0)).toBe("A");
    expect(rowLabel(9)).toBe("J");
    expect(rowLabel(25)).toBe("Z");
  });

  it("continues with double letters after Z", () => {
    expect(rowLabel(26)).toBe("AA");
    expect(rowLabel(27)).toBe("AB");
    expect(rowLabel(52)).toBe("BA");
  });
});

describe("SEATING_PLANS", () => {
  it("defines exactly the three presets", () => {
    expect(PLAN_IDS).toHaveLength(3);
    expect(PLAN_IDS).toEqual(["THEATRE", "ARENA", "CONCERT_HALL"]);
  });

  it("uses exactly the three tier names in every plan", () => {
    for (const plan of Object.values(SEATING_PLANS)) {
      expect(plan.tiers.map((tier) => tier.name)).toEqual(SEAT_TIER_NAMES);
    }
  });

  it("defines positive row and seat counts in every tier", () => {
    for (const plan of Object.values(SEATING_PLANS)) {
      for (const tier of plan.tiers) {
        expect(tier.rows).toBeGreaterThan(0);
        expect(Number.isInteger(tier.rows)).toBe(true);
        if (tier.rowSeats) {
          expect(tier.rowSeats).toHaveLength(tier.rows);
          for (const count of tier.rowSeats) {
            expect(count).toBeGreaterThan(0);
            expect(Number.isInteger(count)).toBe(true);
          }
        } else {
          expect(tier.seatsPerRow).toBeGreaterThan(0);
          expect(Number.isInteger(tier.seatsPerRow)).toBe(true);
        }
      }
    }
  });

  it("defines the arena as seven ring rows A-G with 20 to 68 seats", () => {
    const arena = SEATING_PLANS.ARENA;
    expect(arena.tiers.map((tier) => tier.name)).toEqual([
      "VIP",
      "Premium",
      "Standard",
    ]);
    expect(arena.tiers.map((tier) => tier.rowSeats)).toEqual([
      [20, 28],
      [36, 44],
      [52, 60, 68],
    ]);
  });
});

describe("expandSeatingPlan", () => {
  it.each(PLAN_IDS)("continues row letters across tiers for %s", (planId) => {
    const expanded = expandSeatingPlan(planId);
    const allRowLabels = expanded.tiers.flatMap((tier) =>
      tier.rows.map((row) => row.rowLabel),
    );
    const expected = allRowLabels.map((_, index) => rowLabel(index));
    expect(allRowLabels).toEqual(expected);
    expect(new Set(allRowLabels).size).toBe(allRowLabels.length);
  });

  it.each(PLAN_IDS)("has unique seat labels within %s", (planId) => {
    const expanded = expandSeatingPlan(planId);
    const labels = expanded.tiers.flatMap((tier) =>
      tier.rows.flatMap((row) =>
        row.seatNumbers.map((number) => seatLabel(row.rowLabel, number)),
      ),
    );
    expect(labels.length).toBe(expanded.seatCount);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it.each(PLAN_IDS)("numbers seats from 1 to the row's seat count in every row of %s", (planId) => {
    const plan = SEATING_PLANS[planId];
    const expanded = expandSeatingPlan(planId);
    expanded.tiers.forEach((tier, tierIndex) => {
      const rowSeats = tierRowSeats(plan.tiers[tierIndex]);
      tier.rows.forEach((row, rowIndex) => {
        expect(row.seatNumbers).toEqual(
          Array.from({ length: rowSeats[rowIndex] }, (_, i) => i + 1),
        );
      });
      expect(tier.seatCount).toBe(rowSeats.reduce((sum, count) => sum + count, 0));
    });
  });

  it("builds the theatre plan as VIP A-B, Premium C-F, Standard G-L", () => {
    const expanded = expandSeatingPlan("THEATRE");
    expect(expanded.tiers.map((tier) => tier.name)).toEqual([
      "VIP",
      "Premium",
      "Standard",
    ]);
    expect(expanded.tiers[0].rows.map((row) => row.rowLabel)).toEqual(["A", "B"]);
    expect(expanded.tiers[1].rows.map((row) => row.rowLabel)).toEqual([
      "C",
      "D",
      "E",
      "F",
    ]);
    expect(expanded.tiers[2].rows.map((row) => row.rowLabel)).toEqual([
      "G",
      "H",
      "I",
      "J",
      "K",
      "L",
    ]);
    expect(expanded.seatCount).toBe(2 * 8 + 4 * 12 + 6 * 16);
  });

  it("builds the arena plan as VIP A-B, Premium C-D, Standard E-G with 308 seats", () => {
    const expanded = expandSeatingPlan("ARENA");
    expect(expanded.tiers.map((tier) => tier.rows.map((row) => row.rowLabel))).toEqual([
      ["A", "B"],
      ["C", "D"],
      ["E", "F", "G"],
    ]);
    expect(expanded.tiers.map((tier) => tier.rows.map((row) => row.seatNumbers.length))).toEqual([
      [20, 28],
      [36, 44],
      [52, 60, 68],
    ]);
    expect(expanded.seatCount).toBe(20 + 28 + 36 + 44 + 52 + 60 + 68);
    expect(expanded.seatCount).toBe(308);
  });

  it("keeps the concert hall at 208 seats", () => {
    expect(expandSeatingPlan("CONCERT_HALL").seatCount).toBe(208);
  });
});
