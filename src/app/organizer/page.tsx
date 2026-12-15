"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ConfirmDialog from "@/components/organizer/ConfirmDialog";
import EventDate from "@/components/EventDate";
import Meter from "@/components/ui/Meter";
import { formatCents } from "@/lib/format";
import type { EventJson } from "@/lib/eventApi";
import { SEATING_PLANS } from "@/lib/seatingPlans";

export default function OrganizerPage() {
  const [events, setEvents] = useState<EventJson[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventJson | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch("/api/events", { cache: "no-store" });
        if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        const data = (await response.json()) as EventJson[];
        if (cancelled) return;
        setEvents(data);
        setLoadError(null);
      } catch {
        if (!cancelled) setLoadError("Could not load events. Is the server running?");
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/events/${deleteTarget.id}`, { method: "DELETE" });
      if (response.ok) {
        setDeleteTarget(null);
        setReloadKey((key) => key + 1);
      } else {
        const data = (await response.json()) as { error?: string };
        setDeleteError(data.error ?? "Could not delete this event.");
      }
    } catch {
      setDeleteError("Could not reach the server.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="tracked-label">Backstage</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
            Organizer
          </h1>
          <p className="mt-2 text-sm text-muted">
            Create events and manage their details.
          </p>
        </div>
        <Link href="/organizer/new" className="btn-primary">
          Create event
        </Link>
      </div>

      {loadError ? <p className="banner-error mt-6">{loadError}</p> : null}

      {events && events.length === 0 ? (
        <div className="card mt-8 text-center">
          <p className="font-display text-xl">No events yet</p>
          <p className="mt-1 text-sm text-muted">
            Create your first event to start selling seats.
          </p>
          <Link href="/organizer/new" className="btn-primary mt-5">
            Create event
          </Link>
        </div>
      ) : null}

      <div className="mt-10 flex flex-col">
        {events?.map((event, index) => {
          const seatsLeft = event.totalSeats - event.seatsSold;
          return (
            <article
              key={event.id}
              className="fade-up grid grid-cols-1 gap-4 border-t border-edge py-6 sm:grid-cols-[1fr_auto] sm:items-start"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="font-display text-2xl tracking-tight">
                    {event.title}
                  </h2>
                  <span className="pill">
                    {SEATING_PLANS[event.seatingPlan].label}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  <EventDate iso={event.date} /> · {event.venue}
                </p>
                <p className="tabular mt-2 text-xs text-muted">
                  {event.tiers
                    .map((tier) => `${tier.name} ${formatCents(tier.priceCents)}`)
                    .join("  ·  ")}
                </p>
                <Meter
                  label={seatsLeft === 0 ? "Sold out" : "Seats sold"}
                  value={event.seatsSold}
                  max={event.totalSeats}
                  className="mt-3 max-w-xs"
                />
              </div>
              <div className="flex gap-3 sm:justify-self-end">
                <Link href={`/organizer/${event.id}/edit`} className="btn-secondary">
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteTarget(event);
                  }}
                  className="btn-danger"
                >
                  Delete
                </button>
              </div>
            </article>
          );
        })}
        {events && events.length > 0 ? (
          <div className="border-t border-edge" aria-hidden="true" />
        ) : null}
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete event"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}"? This permanently removes its tiers and seats.`
            : ""
        }
        error={deleteError}
        confirmLabel="Delete event"
        busy={deleteBusy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
