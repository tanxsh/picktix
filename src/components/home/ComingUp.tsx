import Link from "next/link";
import DateBlock from "@/components/DateBlock";
import Meter from "@/components/ui/Meter";
import PlanPoster from "@/components/ui/PlanPoster";
import { listUpcomingEvents } from "@/lib/eventStore";
import { formatCents } from "@/lib/format";
import { SEATING_PLANS } from "@/lib/seatingPlans";

export default async function ComingUp() {
  const events = await listUpcomingEvents(3);

  if (events.length === 0) {
    return (
      <div className="card mt-6 text-center">
        <p className="font-display text-xl">No events yet</p>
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
    <div className="mt-6 flex flex-col gap-4">
      {events.map((event, index) => {
        const lowestPrice = Math.min(...event.tiers.map((tier) => tier.priceCents));
        const seatsLeft = event.totalSeats - event.seatsSold;
        return (
          <Link
            key={event.id}
            href={`/events/${event.id}`}
            className="ticket-notch fade-up group flex items-stretch overflow-hidden rounded-md border border-edge bg-surface-1 transition-all duration-200 hover:border-edge-strong hover:shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
            style={{ animationDelay: `${index * 70}ms` }}
            aria-label={`Pick seats for ${event.title}`}
          >
            <div className="hidden w-28 shrink-0 items-center justify-center border-r border-dashed border-edge-strong bg-surface-2 p-4 sm:flex">
              <PlanPoster plan={event.seatingPlan} className="h-full w-full" />
            </div>
            <div className="flex w-16 shrink-0 flex-col items-center justify-center border-r border-edge bg-surface-2 py-4">
              <DateBlock iso={event.date.toISOString()} />
            </div>
            <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end">
              <div>
                <p className="tracked-label">
                  {SEATING_PLANS[event.seatingPlan].label}
                </p>
                <h3 className="mt-1 font-display text-2xl leading-tight tracking-tight transition-colors duration-150 group-hover:text-accent-strong">
                  {event.title}
                </h3>
                <p className="mt-1 text-sm text-muted">{event.venue}</p>
              </div>
              <div className="flex items-end gap-8">
                <div className="text-right">
                  <p className="tracked-label">From</p>
                  <p className="tabular mt-1 text-xl text-accent">
                    {formatCents(lowestPrice)}
                  </p>
                </div>
                <Meter
                  label={seatsLeft === 0 ? "Sold out" : "Seats left"}
                  value={seatsLeft}
                  max={event.totalSeats}
                  className="w-36"
                />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
