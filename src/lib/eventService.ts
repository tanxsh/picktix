import type { SeatingPlan } from "@prisma/client";
import { prisma } from "./prisma";
import {
  expandSeatingPlan,
  SEATING_PLANS,
  SEAT_TIER_NAMES,
  type ExpandedSeatingPlan,
  type SeatTierName,
  type SeatingPlanId,
} from "./seatingPlans";

export interface CreateEventInput {
  title: string;
  venue: string;
  date: Date;
  seatingPlan: SeatingPlanId;
  tierPricesCents: Record<SeatTierName, number>;
}

export interface CreatedEventTier {
  id: string;
  name: string;
  priceCents: number;
  seatCount: number;
}

export interface CreatedEvent {
  id: string;
  title: string;
  venue: string;
  date: Date;
  seatingPlan: SeatingPlan;
  tiers: CreatedEventTier[];
}

function validateInput(input: CreateEventInput): ExpandedSeatingPlan {
  if (typeof input.title !== "string" || input.title.trim().length === 0) {
    throw new Error("Event title is required");
  }
  if (typeof input.venue !== "string" || input.venue.trim().length === 0) {
    throw new Error("Event venue is required");
  }
  if (!(input.date instanceof Date) || Number.isNaN(input.date.getTime())) {
    throw new Error("Event date must be a valid date");
  }
  const plan = SEATING_PLANS[input.seatingPlan];
  if (!plan) {
    throw new Error(`Unknown seating plan: ${String(input.seatingPlan)}`);
  }
  if (typeof input.tierPricesCents !== "object" || input.tierPricesCents === null) {
    throw new Error("Tier prices are required");
  }
  for (const name of SEAT_TIER_NAMES) {
    const price = input.tierPricesCents[name];
    if (typeof price !== "number" || !Number.isInteger(price) || price < 0) {
      throw new Error(`Price for tier "${name}" must be a non-negative integer (cents)`);
    }
  }
  return expandSeatingPlan(plan.id);
}

export async function createEventWithTiersAndSeats(
  input: CreateEventInput,
): Promise<CreatedEvent> {
  const expanded = validateInput(input);
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.create({
      data: {
        title: input.title.trim(),
        venue: input.venue.trim(),
        date: input.date,
        seatingPlan: input.seatingPlan,
      },
    });
    const tiers: CreatedEventTier[] = [];
    for (const tier of expanded.tiers) {
      const priceCents = input.tierPricesCents[tier.name];
      const seatTier = await tx.seatTier.create({
        data: {
          name: tier.name,
          priceCents,
          eventId: event.id,
        },
      });
      await tx.seat.createMany({
        data: tier.rows.flatMap((row) =>
          row.seatNumbers.map((number) => ({
            tierId: seatTier.id,
            rowLabel: row.rowLabel,
            number,
          })),
        ),
      });
      tiers.push({
        id: seatTier.id,
        name: tier.name,
        priceCents,
        seatCount: tier.seatCount,
      });
    }
    return {
      id: event.id,
      title: event.title,
      venue: event.venue,
      date: event.date,
      seatingPlan: event.seatingPlan,
      tiers,
    };
  });
}
