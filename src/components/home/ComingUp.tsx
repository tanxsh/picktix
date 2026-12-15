import Link from "next/link";
import EventDate from "@/components/EventDate";
import { listUpcomingEvents } from "@/lib/eventStore";
import { formatCents } from "@/lib/format";
import { SEATING_PLANS } from "@/lib/seatingPlans";

export default async function ComingUp() {
  const events = await listUpcomingEvents(3);

  if (events.length === 0) {
    return (
      <div className="card mt-6 text-center">
        <p className="text-lg font-semibold">No events yet</p>
        <p className="mt-1 text-sm text-muted">
          Be the first to put a show on sale.
        </p>
        <Link href="/organizer" className="btn-secondary mt-5">
          Create an event
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-3">
      {events.map((event) => {
        const lowestPrice = Math.min(...event.tiers.map((tier) => tier.priceCents));
        return (
          <Link
            key={event.id}
            href={`/events/${event.id}`}
            className="card"
            aria-label={`Pick seats for ${event.title}`}
          >
            <h3 className="text-base font-semibold tracking-tight">{event.title}</h3>
            <p className="mt-1 text-sm text-muted">
              <EventDate iso={event.date.toISOString()} />
            </p>
            <p className="text-sm text-muted">{event.venue}</p>
            <p className="mt-3 text-sm">
              <span className="pill">{SEATING_PLANS[event.seatingPlan].label}</span>
            </p>
            <p className="mt-2 text-sm text-muted">from {formatCents(lowestPrice)}</p>
          </Link>
        );
      })}
    </div>
  );
}
