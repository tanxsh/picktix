"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import DateBlock from "@/components/DateBlock";
import Meter from "@/components/ui/Meter";
import PlanPoster from "@/components/ui/PlanPoster";
import { formatCents } from "@/lib/format";
import type { EventJson } from "@/lib/eventApi";
import { SEATING_PLANS } from "@/lib/seatingPlans";

function handleSpotlight(event: MouseEvent<HTMLAnchorElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventJson[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch("/api/events", { cache: "no-store" });
        if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        const data = (await response.json()) as EventJson[];
        if (cancelled) return;
        setEvents(data.filter((event) => new Date(event.date).getTime() > Date.now()));
        setLoadError(null);
      } catch {
        if (!cancelled) setLoadError("Could not load events. Is the server running?");
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <p className="tracked-label">What&apos;s on</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
        Upcoming events
      </h1>
      <p className="mt-2 text-sm text-muted">Pick an event and choose your seats.</p>

      {loadError ? <p className="banner-error mt-6">{loadError}</p> : null}

      {events && events.length === 0 ? (
        <div className="card mt-8 text-center">
          <p className="font-display text-xl">No upcoming events yet</p>
          <p className="mt-1 text-sm text-muted">Check back soon — organizers are on it.</p>
        </div>
      ) : null}

      <div className="mt-10 flex flex-col gap-4">
        {events?.map((event, index) => {
          const lowestPrice = Math.min(...event.tiers.map((tier) => tier.priceCents));
          const seatsLeft = event.totalSeats - event.seatsSold;
          return (
            <Link
              key={event.id}
              href={`/events/${event.id}`}
              className="ticket-notch fade-up group relative flex items-stretch overflow-hidden rounded-md border border-edge bg-surface-1 transition-all duration-200 hover:-translate-y-0.5 hover:border-edge-strong hover:shadow-[0_10px_34px_rgba(0,0,0,0.5)]"
              style={{ animationDelay: `${index * 60}ms` }}
              onMouseMove={handleSpotlight}
              aria-label={`Pick seats for ${event.title}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                style={{
                  background:
                    "radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgba(217, 182, 106, 0.07), transparent 70%)",
                }}
              />
              <div className="hidden w-28 shrink-0 items-center justify-center border-r border-dashed border-edge-strong bg-surface-2 p-4 md:flex">
                <PlanPoster plan={event.seatingPlan} className="h-full w-full" />
              </div>
              <div className="flex w-16 shrink-0 flex-col items-center justify-center border-r border-edge bg-surface-2 py-4">
                <DateBlock iso={event.date} />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end">
                <div>
                  <p className="tracked-label">
                    {SEATING_PLANS[event.seatingPlan].label}
                  </p>
                  <h2 className="mt-1 font-display text-2xl leading-tight tracking-tight transition-colors duration-150 group-hover:text-accent-strong">
                    {event.title}
                  </h2>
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
    </div>
  );
}
