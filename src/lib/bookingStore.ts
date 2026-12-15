import { prisma } from "./prisma";
import { SEAT_TIER_NAMES, type SeatTierName } from "./seatingPlans";
import type { BookingInputData } from "./validateBooking";
import type { BookingJson, EventSeatsJson } from "./eventApi";

export type CreateBookingResult =
  | { status: "created"; booking: BookingJson }
  | { status: "event-not-found" }
  | { status: "seats-invalid" }
  | { status: "seats-taken"; takenSeatIds: string[] };

class SeatsTakenError extends Error {}

function sortTiers<T extends { name: string }>(tiers: T[]): T[] {
  return [...tiers].sort(
    (a, b) =>
      SEAT_TIER_NAMES.indexOf(a.name as SeatTierName) - SEAT_TIER_NAMES.indexOf(b.name as SeatTierName),
  );
}

function bookingCode(): string {
  return `PT-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export function normalizeBookingCode(code: string): string {
  return code.trim().toUpperCase();
}

function paymentRef(): string {
  return `pay_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

function toBookingJson(booking: {
  code: string;
  name: string;
  email: string;
  totalCents: number;
  event: { id: string; title: string; venue: string; date: Date };
  seats: { id: string; rowLabel: string; number: number; tier: { name: string; priceCents: number } }[];
}): BookingJson {
  const tiersByName = new Map<string, { name: string; priceCents: number; seats: { id: string; rowLabel: string; number: number; inBooking: boolean }[] }>();
  for (const seat of sortTiers(booking.seats.map((s) => ({ ...s, name: s.tier.name, priceCents: s.tier.priceCents })))) {
    let tier = tiersByName.get(seat.tier.name);
    if (!tier) {
      tier = { name: seat.tier.name, priceCents: seat.tier.priceCents, seats: [] };
      tiersByName.set(seat.tier.name, tier);
    }
    tier.seats.push({ id: seat.id, rowLabel: seat.rowLabel, number: seat.number, inBooking: true });
  }
  return {
    code: booking.code,
    name: booking.name,
    email: booking.email,
    totalCents: booking.totalCents,
    event: {
      id: booking.event.id,
      title: booking.event.title,
      venue: booking.event.venue,
      date: booking.event.date.toISOString(),
    },
    tiers: sortTiers([...tiersByName.values()]).map((tier) => ({
      name: tier.name,
      priceCents: tier.priceCents,
      seats: tier.seats,
    })),
  };
}

export async function getEventSeats(eventId: string): Promise<EventSeatsJson | null> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      seatTiers: {
        include: { _count: { select: { seats: true } } },
      },
    },
  });
  if (!event) return null;
  const seats = await prisma.seat.findMany({
    where: { tier: { eventId } },
    orderBy: [{ rowLabel: "asc" }, { number: "asc" }],
    select: { id: true, rowLabel: true, number: true, tierId: true, bookingId: true },
  });
  const soldByTier = await prisma.seat.groupBy({
    by: ["tierId"],
    where: { bookingId: { not: null }, tier: { eventId } },
    _count: { _all: true },
  });
  const soldMap = new Map(soldByTier.map((row) => [row.tierId, row._count._all]));
  return {
    id: event.id,
    title: event.title,
    venue: event.venue,
    date: event.date.toISOString(),
    seatingPlan: event.seatingPlan,
    tiers: sortTiers(event.seatTiers).map((tier) => ({
      id: tier.id,
      name: tier.name,
      priceCents: tier.priceCents,
      seatCount: tier._count.seats,
      seatsSold: soldMap.get(tier.id) ?? 0,
    })),
    seats: seats.map((seat) => ({
      id: seat.id,
      rowLabel: seat.rowLabel,
      number: seat.number,
      tierId: seat.tierId,
      taken: seat.bookingId !== null,
    })),
  };
}

export async function createBooking(
  eventId: string,
  input: BookingInputData,
): Promise<CreateBookingResult> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, title: true, venue: true, date: true },
  });
  if (!event) return { status: "event-not-found" };

  const seats = await prisma.seat.findMany({
    where: { id: { in: input.seatIds }, tier: { eventId } },
    include: { tier: { select: { name: true, priceCents: true } } },
  });
  if (seats.length !== input.seatIds.length) {
    return { status: "seats-invalid" };
  }
  const totalCents = seats.reduce((sum, seat) => sum + seat.tier.priceCents, 0);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const booking = await prisma
      .$transaction(async (tx) => {
        const created = await tx.booking.create({
          data: {
            code: bookingCode(),
            name: input.name,
            email: input.email,
            totalCents,
            paymentRef: paymentRef(),
          },
        });
        const claimed = await tx.seat.updateMany({
          where: { id: { in: input.seatIds }, bookingId: null },
          data: { bookingId: created.id },
        });
        if (claimed.count !== input.seatIds.length) {
          throw new SeatsTakenError();
        }
        return created;
      })
      .catch((cause) => {
        if (cause instanceof SeatsTakenError) return null;
        throw cause;
      });
    if (booking) {
      return {
        status: "created",
        booking: toBookingJson({
          code: booking.code,
          name: booking.name,
          email: booking.email,
          totalCents: booking.totalCents,
          event: {
            id: event.id,
            title: event.title,
            venue: event.venue,
            date: event.date,
          },
          seats: seats.map((seat) => ({
            id: seat.id,
            rowLabel: seat.rowLabel,
            number: seat.number,
            tier: { name: seat.tier.name, priceCents: seat.tier.priceCents },
          })),
        }),
      };
    }
    const taken = await prisma.seat.findMany({
      where: { id: { in: input.seatIds }, bookingId: { not: null } },
      select: { id: true },
    });
    if (taken.length > 0) {
      return { status: "seats-taken", takenSeatIds: taken.map((seat) => seat.id) };
    }
  }
  return { status: "seats-taken", takenSeatIds: [] };
}

export async function getBookingByCode(code: string): Promise<BookingJson | null> {
  const booking = await prisma.booking.findUnique({
    where: { code: normalizeBookingCode(code) },
    include: {
      seats: {
        include: {
          tier: {
            include: {
              event: { select: { id: true, title: true, venue: true, date: true } },
            },
          },
        },
      },
    },
  });
  if (!booking || booking.seats.length === 0) return null;
  return toBookingJson({
    code: booking.code,
    name: booking.name,
    email: booking.email,
    totalCents: booking.totalCents,
    event: booking.seats[0].tier.event,
    seats: booking.seats.map((seat) => ({
      id: seat.id,
      rowLabel: seat.rowLabel,
      number: seat.number,
      tier: { name: seat.tier.name, priceCents: seat.tier.priceCents },
    })),
  });
}

export type UpdateBookingResult =
  | { status: "updated"; booking: BookingJson }
  | { status: "not-found" }
  | { status: "seats-invalid" }
  | { status: "seats-taken"; takenSeatIds: string[] };

export async function updateBookingSeats(
  code: string,
  seatIds: string[],
): Promise<UpdateBookingResult> {
  const booking = await prisma.booking.findUnique({
    where: { code: normalizeBookingCode(code) },
    select: {
      id: true,
      seats: { select: { id: true, tier: { select: { eventId: true } } } },
    },
  });
  if (!booking || booking.seats.length === 0) return { status: "not-found" };
  const eventId = booking.seats[0].tier.eventId;

  const seats = await prisma.seat.findMany({
    where: { id: { in: seatIds }, tier: { eventId } },
    include: { tier: { select: { name: true, priceCents: true } } },
  });
  if (seats.length !== seatIds.length) {
    return { status: "seats-invalid" };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.seat.updateMany({
        where: { bookingId: booking.id, id: { notIn: seatIds } },
        data: { bookingId: null },
      });
      const claimed = await tx.seat.updateMany({
        where: {
          id: { in: seatIds },
          OR: [{ bookingId: null }, { bookingId: booking.id }],
        },
        data: { bookingId: booking.id },
      });
      if (claimed.count !== seatIds.length) {
        throw new SeatsTakenError();
      }
      const claimedSeats = await tx.seat.findMany({
        where: { bookingId: booking.id },
        include: { tier: { select: { priceCents: true } } },
      });
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          totalCents: claimedSeats.reduce((sum, seat) => sum + seat.tier.priceCents, 0),
        },
      });
    });
  } catch (cause) {
    if (!(cause instanceof SeatsTakenError)) throw cause;
    const taken = await prisma.seat.findMany({
      where: {
        id: { in: seatIds },
        AND: [{ bookingId: { not: null } }, { bookingId: { not: booking.id } }],
      },
      select: { id: true },
    });
    return { status: "seats-taken", takenSeatIds: taken.map((seat) => seat.id) };
  }
  const updated = await getBookingByCode(code);
  if (!updated) return { status: "not-found" };
  return { status: "updated", booking: updated };
}

export type CancelBookingResult = { status: "cancelled" } | { status: "not-found" };

export async function cancelBooking(code: string): Promise<CancelBookingResult> {
  const booking = await prisma.booking.findUnique({
    where: { code: normalizeBookingCode(code) },
    select: { id: true },
  });
  if (!booking) return { status: "not-found" };
  await prisma.$transaction(async (tx) => {
    await tx.seat.updateMany({
      where: { bookingId: booking.id },
      data: { bookingId: null },
    });
    await tx.booking.delete({ where: { id: booking.id } });
  });
  return { status: "cancelled" };
}
