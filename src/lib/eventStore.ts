import { prisma } from "./prisma";
import { createEventWithTiersAndSeats } from "./eventService";
import { SEAT_TIER_NAMES, type SeatTierName, type SeatingPlanId } from "./seatingPlans";
import type { CreateEventInputData, UpdateEventInputData } from "./validateEvent";

export interface EventTierStats {
  id: string;
  name: string;
  priceCents: number;
  seatCount: number;
  seatsSold: number;
}

export interface EventStats {
  id: string;
  title: string;
  venue: string;
  date: Date;
  seatingPlan: SeatingPlanId;
  tiers: EventTierStats[];
  totalSeats: number;
  seatsSold: number;
}

export type DeleteEventResult =
  | { status: "deleted" }
  | { status: "not-found" }
  | { status: "has-bookings"; bookedSeats: number };

function sortTiers<T extends { name: string }>(tiers: T[]): T[] {
  return [...tiers].sort(
    (a, b) => SEAT_TIER_NAMES.indexOf(a.name as SeatTierName) - SEAT_TIER_NAMES.indexOf(b.name as SeatTierName),
  );
}

async function seatsSoldByTier(eventId: string): Promise<Map<string, number>> {
  const grouped = await prisma.seat.groupBy({
    by: ["tierId"],
    where: { bookingId: { not: null }, tier: { eventId } },
    _count: { _all: true },
  });
  return new Map(grouped.map((row) => [row.tierId, row._count._all]));
}

function toEventStats(
  event: {
    id: string;
    title: string;
    venue: string;
    date: Date;
    seatingPlan: SeatingPlanId;
  },
  tiers: { id: string; name: string; priceCents: number; _count: { seats: number } }[],
  soldByTier: Map<string, number>,
): EventStats {
  const mappedTiers: EventTierStats[] = sortTiers(tiers).map((tier) => ({
    id: tier.id,
    name: tier.name,
    priceCents: tier.priceCents,
    seatCount: tier._count.seats,
    seatsSold: soldByTier.get(tier.id) ?? 0,
  }));
  return {
    id: event.id,
    title: event.title,
    venue: event.venue,
    date: event.date,
    seatingPlan: event.seatingPlan,
    tiers: mappedTiers,
    totalSeats: mappedTiers.reduce((sum, tier) => sum + tier.seatCount, 0),
    seatsSold: mappedTiers.reduce((sum, tier) => sum + tier.seatsSold, 0),
  };
}

export async function listEvents(): Promise<EventStats[]> {
  const events = await prisma.event.findMany({
    orderBy: { date: "asc" },
    include: {
      seatTiers: {
        include: { _count: { select: { seats: true } } },
      },
    },
  });
  return Promise.all(
    events.map(async (event) => {
      const soldByTier = await seatsSoldByTier(event.id);
      return toEventStats(event, event.seatTiers, soldByTier);
    }),
  );
}

export async function listUpcomingEvents(limit: number): Promise<EventStats[]> {
  const events = await listEvents();
  const now = Date.now();
  return events.filter((event) => event.date.getTime() > now).slice(0, limit);
}

export async function getEventById(id: string): Promise<EventStats | null> {
  const event = await prisma.event.findUnique({
    where: { id },
    include: {
      seatTiers: {
        include: { _count: { select: { seats: true } } },
      },
    },
  });
  if (!event) return null;
  const soldByTier = await seatsSoldByTier(event.id);
  return toEventStats(event, event.seatTiers, soldByTier);
}

export async function createEvent(input: CreateEventInputData): Promise<EventStats> {
  const created = await createEventWithTiersAndSeats({
    title: input.title,
    venue: input.venue,
    date: input.date,
    seatingPlan: input.seatingPlan,
    tierPricesCents: input.tierPricesCents,
  });
  const stored = await getEventById(created.id);
  if (!stored) {
    throw new Error(`Event ${created.id} disappeared after creation`);
  }
  return stored;
}

export async function updateEvent(
  id: string,
  input: UpdateEventInputData,
): Promise<EventStats | null> {
  const existing = await prisma.event.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return null;
  await prisma.$transaction(async (tx) => {
    await tx.event.update({
      where: { id },
      data: { title: input.title, venue: input.venue, date: input.date },
    });
    for (const name of SEAT_TIER_NAMES) {
      await tx.seatTier.updateMany({
        where: { eventId: id, name },
        data: { priceCents: input.tierPricesCents[name] },
      });
    }
  });
  return getEventById(id);
}

export async function deleteEvent(id: string): Promise<DeleteEventResult> {
  const existing = await prisma.event.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return { status: "not-found" };
  const bookedSeats = await prisma.seat.count({
    where: { tier: { eventId: id }, bookingId: { not: null } },
  });
  if (bookedSeats > 0) {
    return { status: "has-bookings", bookedSeats };
  }
  await prisma.event.delete({ where: { id } });
  return { status: "deleted" };
}
