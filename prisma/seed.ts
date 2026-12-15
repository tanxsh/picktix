import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { createEventWithTiersAndSeats } from "../src/lib/eventService";
import { expandSeatingPlan, type SeatTierName, type SeatingPlanId } from "../src/lib/seatingPlans";

interface SeedEventDefinition {
  title: string;
  venue: string;
  seatingPlan: SeatingPlanId;
  daysFromNow: number;
  tierPricesCents: Record<SeatTierName, number>;
}

const SEEDED_EVENTS: SeedEventDefinition[] = [
  {
    title: "The Annual Spring Musical",
    venue: "Mayer Theater",
    seatingPlan: "THEATRE",
    daysFromNow: 14,
    tierPricesCents: { VIP: 8500, Premium: 5500, Standard: 3000 },
  },
  {
    title: "Champions Cup Finals",
    venue: "Leavey Center",
    seatingPlan: "ARENA",
    daysFromNow: 30,
    tierPricesCents: { VIP: 12000, Premium: 8000, Standard: 4500 },
  },
  {
    title: "An Evening of Jazz",
    venue: "Music Recital Hall",
    seatingPlan: "CONCERT_HALL",
    daysFromNow: 21,
    tierPricesCents: { VIP: 9500, Premium: 6500, Standard: 3500 },
  },
];

const FAKE_BUYERS = [
  { name: "Ava Martinez", email: "ava.martinez@example.com" },
  { name: "Liam Chen", email: "liam.chen@example.com" },
  { name: "Priya Natarajan", email: "priya.natarajan@example.com" },
  { name: "Noah Okafor", email: "noah.okafor@example.com" },
  { name: "Sofia Rossi", email: "sofia.rossi@example.com" },
];

const SEATS_PER_BOOKING = 2;

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function fakeCode(): string {
  return `PT-${crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

async function removeOutdatedLayout(def: SeedEventDefinition): Promise<boolean> {
  const existing = await prisma.event.findFirst({
    where: { title: def.title },
    select: { id: true },
  });
  if (!existing) return false;

  const expected = expandSeatingPlan(def.seatingPlan);
  const seatCount = await prisma.seat.count({
    where: { tier: { eventId: existing.id } },
  });
  const seatRows = await prisma.seat.findMany({
    distinct: ["rowLabel"],
    where: { tier: { eventId: existing.id } },
    select: { rowLabel: true },
  });
  const expectedRows = expected.tiers.reduce((sum, tier) => sum + tier.rows.length, 0);
  if (seatCount === expected.seatCount && seatRows.length === expectedRows) {
    return false;
  }

  const eventBookings = await prisma.booking.findMany({
    where: { seats: { some: { tier: { eventId: existing.id } } } },
    include: { seats: { select: { tier: { select: { eventId: true } } } } },
  });
  const demoBookingIds = eventBookings
    .filter((booking) =>
      booking.seats.every((seat) => seat.tier.eventId === existing.id),
    )
    .map((booking) => booking.id);
  const nonDemoBookings = eventBookings.length - demoBookingIds.length;
  if (nonDemoBookings > 0) {
    console.log(
      `Event "${def.title}" has an outdated layout but ${nonDemoBookings} non-demo booking(s); leaving it untouched`,
    );
    return true;
  }

  if (demoBookingIds.length > 0) {
    await prisma.booking.deleteMany({ where: { id: { in: demoBookingIds } } });
  }
  await prisma.event.delete({ where: { id: existing.id } });
  console.log(
    `Removed outdated "${def.title}" (${seatCount} seats across ${seatRows.length} rows) and ${demoBookingIds.length} demo booking(s)`,
  );
  return true;
}

async function seedEvent(def: SeedEventDefinition): Promise<void> {
  const recreated = await removeOutdatedLayout(def);
  const existing = await prisma.event.findFirst({
    where: { title: def.title },
    select: { id: true },
  });
  if (existing && !recreated) {
    console.log(`Event "${def.title}" already exists, skipping`);
    return;
  }
  if (existing) {
    console.log(`Event "${def.title}" still exists after layout check, skipping`);
    return;
  }
  const event = await createEventWithTiersAndSeats({
    title: def.title,
    venue: def.venue,
    date: daysFromNow(def.daysFromNow),
    seatingPlan: def.seatingPlan,
    tierPricesCents: def.tierPricesCents,
  });
  const seatCount = event.tiers.reduce((sum, tier) => sum + tier.seatCount, 0);
  console.log(`Created event "${event.title}" (${def.seatingPlan}, ${seatCount} seats)`);
}

async function seedBookings(def: SeedEventDefinition): Promise<void> {
  const event = await prisma.event.findFirst({
    where: { title: def.title },
    include: { seatTiers: { orderBy: { name: "desc" } } },
  });
  if (!event) return;
  const existingBookings = await prisma.booking.count({
    where: { seats: { some: { tier: { eventId: event.id } } } },
  });
  if (existingBookings > 0) {
    console.log(`Bookings for "${def.title}" already exist, skipping`);
    return;
  }
  for (let i = 0; i < FAKE_BUYERS.length; i += 1) {
    const buyer = FAKE_BUYERS[i];
    const tier = event.seatTiers[i % event.seatTiers.length];
    const seats = await prisma.seat.findMany({
      where: { tierId: tier.id, bookingId: null },
      orderBy: [{ rowLabel: "asc" }, { number: "asc" }],
      take: SEATS_PER_BOOKING,
    });
    if (seats.length < SEATS_PER_BOOKING) break;
    const booking = await prisma.booking.create({
      data: {
        code: fakeCode(),
        name: buyer.name,
        email: buyer.email,
        totalCents: tier.priceCents * seats.length,
        paymentRef: `pay_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
        seats: { connect: seats.map((seat) => ({ id: seat.id })) },
      },
    });
    console.log(
      `Booking ${booking.code}: ${buyer.name} -> ${seats.length}x ${tier.name} ($${(booking.totalCents / 100).toFixed(2)})`,
    );
  }
}

async function main(): Promise<void> {
  for (const def of SEEDED_EVENTS) {
    await seedEvent(def);
  }
  for (const def of SEEDED_EVENTS) {
    await seedBookings(def);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
