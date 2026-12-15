import type { SeatingPlan } from "@prisma/client";

export const SEAT_TIER_NAMES = ["VIP", "Premium", "Standard"] as const;

export type SeatTierName = (typeof SEAT_TIER_NAMES)[number];

export type SeatingPlanId = SeatingPlan;

export interface TierPlan {
  name: SeatTierName;
  rows: number;
  seatsPerRow?: number;
  rowSeats?: number[];
}

export interface SeatingPlanDefinition {
  id: SeatingPlanId;
  label: string;
  tiers: TierPlan[];
}

export function tierRowSeats(tier: TierPlan): number[] {
  if (tier.rowSeats && tier.rowSeats.length > 0) {
    return tier.rowSeats;
  }
  return Array.from({ length: tier.rows }, () => tier.seatsPerRow ?? 0);
}

export const SEATING_PLANS: Record<SeatingPlanId, SeatingPlanDefinition> = {
  THEATRE: {
    id: "THEATRE",
    label: "Theatre",
    tiers: [
      { name: "VIP", rows: 2, seatsPerRow: 8 },
      { name: "Premium", rows: 4, seatsPerRow: 12 },
      { name: "Standard", rows: 6, seatsPerRow: 16 },
    ],
  },
  ARENA: {
    id: "ARENA",
    label: "Arena",
    tiers: [
      { name: "VIP", rows: 2, rowSeats: [20, 28] },
      { name: "Premium", rows: 2, rowSeats: [36, 44] },
      { name: "Standard", rows: 3, rowSeats: [52, 60, 68] },
    ],
  },
  CONCERT_HALL: {
    id: "CONCERT_HALL",
    label: "Concert hall",
    tiers: [
      { name: "VIP", rows: 2, seatsPerRow: 6 },
      { name: "Premium", rows: 3, seatsPerRow: 12 },
      { name: "Standard", rows: 8, seatsPerRow: 20 },
    ],
  },
};

export function rowLabel(index: number): string {
  let label = "";
  let n = index;
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export function seatLabel(row: string, number: number): string {
  return `${row}${number}`;
}

export interface PlannedRow {
  rowLabel: string;
  seatNumbers: number[];
}

export interface PlannedTier {
  name: SeatTierName;
  rows: PlannedRow[];
  seatCount: number;
}

export interface ExpandedSeatingPlan {
  id: SeatingPlanId;
  label: string;
  tiers: PlannedTier[];
  seatCount: number;
}

export function expandSeatingPlan(id: SeatingPlanId): ExpandedSeatingPlan {
  const plan = SEATING_PLANS[id];
  let rowIndex = 0;
  let totalSeats = 0;
  const tiers = plan.tiers.map((tier) => {
    const rowSeats = tierRowSeats(tier);
    const rows: PlannedRow[] = [];
    for (let r = 0; r < rowSeats.length; r += 1) {
      const seatNumbers: number[] = [];
      for (let s = 1; s <= rowSeats[r]; s += 1) {
        seatNumbers.push(s);
      }
      rows.push({ rowLabel: rowLabel(rowIndex), seatNumbers });
      rowIndex += 1;
      totalSeats += rowSeats[r];
    }
    return {
      name: tier.name,
      rows,
      seatCount: rowSeats.reduce((sum, count) => sum + count, 0),
    };
  });
  return { id: plan.id, label: plan.label, tiers, seatCount: totalSeats };
}
