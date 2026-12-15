"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ConfirmDialog from "@/components/organizer/ConfirmDialog";
import EventDate from "@/components/EventDate";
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
    <div className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Organizer</h1>
          <p className="mt-1 text-sm text-muted">Create events and manage their details.</p>
        </div>
        <Link href="/organizer/new" className="btn-primary">
          Create event
        </Link>
      </div>

      {loadError ? <p className="banner-error mt-6">{loadError}</p> : null}

      {events && events.length === 0 ? (
        <div className="card mt-8 text-center">
          <p className="text-lg font-semibold">No events yet</p>
          <p className="mt-1 text-sm text-muted">
            Create your first event to start selling seats.
          </p>
          <Link href="/organizer/new" className="btn-primary mt-5">
            Create event
          </Link>
        </div>
      ) : null}

      <div className="mt-8 flex flex-col gap-4">
        {events?.map((event) => (
          <article key={event.id} className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">{event.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  <EventDate iso={event.date} /> · {event.venue}
                </p>
                <p className="mt-2 text-sm">
                  <span className="pill">{SEATING_PLANS[event.seatingPlan].label}</span>{" "}
                  <span className="text-muted">
                    {event.seatsSold} / {event.totalSeats} seats sold
                  </span>
                </p>
                <p className="mt-2 text-sm text-muted">
                  {event.tiers
                    .map((tier) => `${tier.name} ${formatCents(tier.priceCents)}`)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex gap-3">
                <Link href={`/organizer/${event.id}/edit`} className="btn-secondary">
                  Edit
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeleteTarget(event);
                  }}
                  className="inline-flex items-center justify-center rounded-full bg-red-600 px-6 py-3 text-sm font-medium text-white transition-all hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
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
