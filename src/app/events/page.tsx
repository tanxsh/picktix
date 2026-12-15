"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import EventDate from "@/components/EventDate";
import { formatCents } from "@/lib/format";
import type { EventJson } from "@/lib/eventApi";
import { SEATING_PLANS } from "@/lib/seatingPlans";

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
    <div className="mx-auto w-full max-w-4xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Upcoming events</h1>
      <p className="mt-1 text-sm text-muted">Pick an event and choose your seats.</p>

      {loadError ? <p className="banner-error mt-6">{loadError}</p> : null}

      {events && events.length === 0 ? (
        <div className="card mt-8 text-center">
          <p className="text-lg font-semibold">No upcoming events yet</p>
          <p className="mt-1 text-sm text-muted">Check back soon — organizers are on it.</p>
        </div>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {events?.map((event) => {
          const lowestPrice = Math.min(...event.tiers.map((tier) => tier.priceCents));
          const seatsLeft = event.totalSeats - event.seatsSold;
          return (
            <Link key={event.id} href={`/events/${event.id}`} className="card" aria-label={`Pick seats for ${event.title}`}>
              <h2 className="text-xl font-semibold tracking-tight">{event.title}</h2>
              <p className="mt-1 text-sm text-muted">
                <EventDate iso={event.date} /> · {event.venue}
              </p>
              <p className="mt-3 text-sm">
                <span className="pill">{SEATING_PLANS[event.seatingPlan].label}</span>
              </p>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-muted">from {formatCents(lowestPrice)}</span>
                <span className={seatsLeft === 0 ? "font-medium text-red-600" : "text-muted"}>
                  {seatsLeft === 0 ? "Sold out" : `${seatsLeft} seats left`}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
