"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import SeatMapGrid, { seatText } from "./SeatMapGrid";
import { fetchSeatsJson, EventNotFoundError } from "./SeatMapView";
import EventDate from "@/components/EventDate";
import { formatCents } from "@/lib/format";
import type { BookingJson, EventSeatsJson, SeatJson } from "@/lib/eventApi";
import { MAX_SEATS_PER_BOOKING } from "@/lib/validateBooking";
import { reconcileSelection } from "@/lib/seatSelection";

export default function ChangeSeatsView({ code }: { code: string }) {
  const router = useRouter();
  const [booking, setBooking] = useState<BookingJson | null>(null);
  const [mapData, setMapData] = useState<EventSeatsJson | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const response = await fetch(`/api/bookings/${encodeURIComponent(code)}`, {
          cache: "no-store",
        });
        if (response.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!response.ok) throw new Error(`Booking request failed with ${response.status}`);
        const bookingData = (await response.json()) as BookingJson;
        const currentSeatIds = bookingData.tiers.flatMap((tier) =>
          tier.seats.filter((seat) => seat.inBooking).map((seat) => seat.id),
        );
        const ownIds = new Set(currentSeatIds);
        const seats = await fetchSeatsJson(bookingData.event.id);
        if (cancelled) return;
        setBooking(bookingData);
        setMapData(seats);
        setSelected(reconcileSelection(currentSeatIds, seats.seats, ownIds));
        setLoadError(null);
      } catch (cause) {
        if (cancelled) return;
        setLoadError(
          cause instanceof EventNotFoundError
            ? "The event for this booking no longer exists."
            : "Could not load this booking. Is the server running?",
        );
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [code]);

  const selectedSeats = useMemo(() => {
    if (!mapData) return [];
    return selected
      .map((id) => mapData.seats.find((seat) => seat.id === id))
      .filter((seat): seat is SeatJson => seat !== undefined);
  }, [mapData, selected]);

  const newTotalCents = useMemo(() => {
    if (!mapData) return 0;
    return selectedSeats.reduce((sum, seat) => {
      const tier = mapData.tiers.find((t) => t.id === seat.tierId);
      return sum + (tier?.priceCents ?? 0);
    }, 0);
  }, [mapData, selectedSeats]);

  const oldTotalCents = booking?.totalCents ?? 0;

  function toggleSeat(seat: SeatJson) {
    if (seat.taken && !selected.includes(seat.id)) return;
    setSelected((current) => {
      if (current.includes(seat.id)) {
        return current.filter((id) => id !== seat.id);
      }
      if (current.length >= MAX_SEATS_PER_BOOKING) {
        return current;
      }
      return [...current, seat.id];
    });
  }

  async function handleSave() {
    if (!booking) return;
    setSaving(true);
    setFieldErrors({});
    setSaveError(null);
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(booking.code)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ seatIds: selected }),
      });
      if (response.ok) {
        router.push(`/booking/${booking.code}`);
        return;
      }
      if (response.status === 409) {
        const conflict = (await response.json()) as { takenSeatIds?: string[] };
        const takenIds = new Set(conflict.takenSeatIds ?? []);
        setSelected((current) => current.filter((id) => !takenIds.has(id)));
        try {
          const fresh = await fetchSeatsJson(booking.event.id);
          setMapData(fresh);
          const ownIds = new Set(
            booking.tiers.flatMap((tier) => tier.seats.map((seat) => seat.id)),
          );
          setSelected((current) => reconcileSelection(current, fresh.seats, ownIds));
        } catch {
          setLoadError("Could not refresh the seat map. Please reload the page.");
          return;
        }
        setSaveError(
          "Some seats were just taken. They now show as taken on the map and were removed from your selection — please pick again.",
        );
        return;
      }
      if (response.status === 404) {
        setNotFound(true);
        return;
      }
      if (response.status === 400) {
        const data400 = (await response.json()) as { errors?: Record<string, string> };
        setFieldErrors(data400.errors ?? {});
        return;
      }
      setSaveError("Could not save the change. Please try again.");
    } catch {
      setSaveError("Could not reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-12 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Booking not found</h1>
        <p className="mt-3 text-sm text-muted">
          No booking exists for code {code}. It may have been cancelled.
        </p>
        <Link href="/booking" className="btn-secondary mt-6">
          Look up a booking
        </Link>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-12">
        <p className="banner-error">{loadError}</p>
        <Link href="/booking" className="btn-secondary mt-6">
          Back to lookup
        </Link>
      </div>
    );
  }

  if (!booking || !mapData) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-12 text-sm text-muted">Loading…</div>
    );
  }

  const oldSeatLabels = booking.tiers
    .flatMap((tier) => tier.seats.map((seat) => `${seat.rowLabel}${seat.number}`))
    .join(", ");
  const delta = newTotalCents - oldTotalCents;

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Change seats</h1>
          <p className="mt-1 text-sm text-muted">
            Booking {booking.code} · {booking.event.title} ·{" "}
            <EventDate iso={booking.event.date} />
          </p>
          <p className="mt-1 text-sm text-muted">
            Your current seats: <span className="font-mono">{oldSeatLabels}</span> — click a
            solid seat to keep/claim it, click a dashed seat to release it.
          </p>
        </div>
        <Link href={`/booking/${booking.code}`} className="btn-secondary">
          Back to booking
        </Link>
      </div>

      {saveError ? <p className="banner-error mt-6">{saveError}</p> : null}

      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 overflow-x-auto rounded-2xl border border-edge bg-surface p-6">
          <SeatMapGrid
            data={mapData}
            selectedIds={selected}
            yoursIds={booking.tiers.flatMap((tier) => tier.seats.map((seat) => seat.id))}
            onToggleSeat={toggleSeat}
          />
        </div>

        <aside className="w-full shrink-0 lg:w-72">
          <div className="card lg:sticky lg:top-20">
            <h2 className="text-lg font-semibold tracking-tight">New seats</h2>
            {selectedSeats.length === 0 ? (
              <p className="banner-warning mt-2 text-xs">
                Keep at least one seat — a booking cannot be empty. To give up
                all seats, cancel the booking instead.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-1.5 text-sm">
                {selectedSeats.map((seat) => {
                  const tier = mapData.tiers.find((t) => t.id === seat.tierId);
                  const isYours = booking.tiers.some((t) =>
                    t.seats.some((s) => s.id === seat.id),
                  );
                  return (
                    <li key={seat.id} className="flex items-center justify-between">
                      <span>
                        {seatText(seat.rowLabel, seat.number)}{" "}
                        <span className="text-muted">
                          · {tier?.name} · {isYours ? "yours" : "new"}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="text-muted">{formatCents(tier?.priceCents ?? 0)}</span>
                        <button
                          type="button"
                          onClick={() => toggleSeat(seat)}
                          aria-label={`Deselect seat ${seatText(seat.rowLabel, seat.number)}`}
                          className="text-muted transition-colors hover:text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            {selectedSeats.length === MAX_SEATS_PER_BOOKING ? (
              <p className="banner-warning mt-3 text-xs">
                Maximum {MAX_SEATS_PER_BOOKING} seats per booking.
              </p>
            ) : null}
            <div className="mt-4 flex flex-col gap-1 border-t border-edge pt-3 text-sm">
              <p className="flex justify-between text-muted">
                <span>Old total</span>
                <span>{formatCents(oldTotalCents)}</span>
              </p>
              <p className="flex justify-between font-semibold">
                <span>New total</span>
                <span>{formatCents(newTotalCents)}</span>
              </p>
              {delta !== 0 && selectedSeats.length > 0 ? (
                <p className="text-xs text-muted">
                  {delta > 0 ? "Additional" : "Refund"} on save: {formatCents(Math.abs(delta))}{" "}
                  (demo payment, no real charge)
                </p>
              ) : null}
            </div>
            {fieldErrors.seatIds ? (
              <p className="field-error mt-2">{fieldErrors.seatIds}</p>
            ) : null}
            <button
              type="button"
              className="btn-primary mt-4 w-full"
              disabled={selectedSeats.length === 0 || saving}
              onClick={() => void handleSave()}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
