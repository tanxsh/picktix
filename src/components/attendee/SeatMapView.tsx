"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { formatCents } from "@/lib/format";
import type { EventSeatsJson, SeatJson } from "@/lib/eventApi";
import { SEATING_PLANS } from "@/lib/seatingPlans";
import { MAX_SEATS_PER_BOOKING } from "@/lib/validateBooking";
import { reconcileSelection } from "@/lib/seatSelection";
import EventDate from "@/components/EventDate";
import SeatMapGrid, { seatText } from "./SeatMapGrid";

export class EventNotFoundError extends Error {}

export async function fetchSeatsJson(eventId: string): Promise<EventSeatsJson> {
  const response = await fetch(`/api/events/${eventId}/seats`, { cache: "no-store" });
  if (response.status === 404) {
    throw new EventNotFoundError();
  }
  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }
  return (await response.json()) as EventSeatsJson;
}

export default function SeatMapView({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [data, setData] = useState<EventSeatsJson | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [step, setStep] = useState<"map" | "checkout">("map");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const seats = await fetchSeatsJson(eventId);
        if (cancelled) return;
        setData(seats);
        setLoadError(null);
        setSelected((current) => reconcileSelection(current, seats.seats));
      } catch (cause) {
        if (cancelled) return;
        setLoadError(
          cause instanceof EventNotFoundError
            ? "Event not found."
            : "Could not load the seat map. Is the server running?",
        );
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const selectedSeats = useMemo(() => {
    if (!data) return [];
    return selected
      .map((id) => data.seats.find((seat) => seat.id === id))
      .filter((seat): seat is SeatJson => seat !== undefined);
  }, [data, selected]);

  const totalCents = useMemo(() => {
    if (!data) return 0;
    return selectedSeats.reduce((sum, seat) => {
      const tier = data.tiers.find((t) => t.id === seat.tierId);
      return sum + (tier?.priceCents ?? 0);
    }, 0);
  }, [data, selectedSeats]);

  function toggleSeat(seat: SeatJson) {
    if (seat.taken) return;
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

  async function handlePay() {
    if (!data) return;
    setSubmitting(true);
    setFieldErrors({});
    setSubmitError(null);
    try {
      const response = await fetch(`/api/events/${data.id}/bookings`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: buyerName, email: buyerEmail, seatIds: selected }),
      });
      if (response.status === 201) {
        const booking = (await response.json()) as { code: string };
        router.push(`/booking/${booking.code}?new=1`);
        return;
      }
      if (response.status === 409) {
        const conflict = (await response.json()) as { takenSeatIds?: string[] };
        const takenIds = new Set(conflict.takenSeatIds ?? []);
        setSelected((current) => current.filter((id) => !takenIds.has(id)));
        try {
          const fresh = await fetchSeatsJson(data.id);
          setData(fresh);
          setSelected((current) => reconcileSelection(current, fresh.seats));
        } catch {
          setLoadError("Could not refresh the seat map. Please reload the page.");
          setStep("map");
          return;
        }
        setSubmitError(
          "Some seats were just taken. They now show as taken on the map and were removed from your selection — please pick again.",
        );
        setStep("map");
        return;
      }
      if (response.status === 400) {
        const data400 = (await response.json()) as { errors?: Record<string, string> };
        setFieldErrors(data400.errors ?? {});
        return;
      }
      setSubmitError("Payment failed unexpectedly. Please try again.");
    } catch {
      setSubmitError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-4xl px-6 py-12">
        <p className="banner-warning">{loadError}</p>
        <Link href="/events" className="btn-secondary mt-6">
          Back to events
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto w-full max-w-4xl px-6 py-12 text-sm text-muted">Loading…</div>
    );
  }

  const plan = SEATING_PLANS[data.seatingPlan];

  if (step === "checkout") {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
        <p className="mt-1 text-sm text-muted">
          {data.title} · {data.venue}
        </p>

        {submitError ? <p className="banner-error mt-6">{submitError}</p> : null}

        <div className="card mt-6">
          <h2 className="text-lg font-semibold tracking-tight">Order summary</h2>
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            {selectedSeats.map((seat) => {
              const tier = data.tiers.find((t) => t.id === seat.tierId);
              return (
                <li key={seat.id} className="flex justify-between">
                  <span>
                    Seat {seatText(seat.rowLabel, seat.number)} · {tier?.name}
                  </span>
                  <span className="text-muted">{formatCents(tier?.priceCents ?? 0)}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 flex justify-between border-t border-edge pt-3 text-sm font-semibold">
            <span>Total</span>
            <span>{formatCents(totalCents)}</span>
          </p>
        </div>

        <form
          className="card mt-4 flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void handlePay();
          }}
          noValidate
        >
          <div>
            <label htmlFor="buyer-name" className="field-label">
              Name
            </label>
            <input
              id="buyer-name"
              className="field-input mt-1"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Ava Martinez"
            />
            {fieldErrors.name ? <p className="field-error">{fieldErrors.name}</p> : null}
          </div>
          <div>
            <label htmlFor="buyer-email" className="field-label">
              Email
            </label>
            <input
              id="buyer-email"
              type="email"
              className="field-input mt-1"
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              placeholder="ava@example.com"
            />
            {fieldErrors.email ? <p className="field-error">{fieldErrors.email}</p> : null}
          </div>
          {fieldErrors.seatIds ? <p className="field-error">{fieldErrors.seatIds}</p> : null}
          <div className="flex justify-end gap-3">
            <button type="button" className="btn-secondary" onClick={() => setStep("map")}>
              Back to seat map
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Paying…" : "Demo payment, no real charge"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{data.title}</h1>
          <p className="mt-1 text-sm text-muted">
            <EventDate iso={data.date} /> · {data.venue} · {plan.label}
          </p>
        </div>
        <Link href="/events" className="btn-secondary">
          All events
        </Link>
      </div>

      {submitError ? <p className="banner-error mt-6">{submitError}</p> : null}

      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 overflow-x-auto rounded-2xl border border-edge bg-surface p-6">
          <SeatMapGrid data={data} selectedIds={selected} onToggleSeat={toggleSeat} />
        </div>

        <aside className="w-full shrink-0 lg:w-72">
          <div className="card lg:sticky lg:top-20">
            <h2 className="text-lg font-semibold tracking-tight">Your seats</h2>
            {selectedSeats.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                No seats selected yet — pick up to {MAX_SEATS_PER_BOOKING} on the map.
              </p>
            ) : (
              <ul className="mt-3 flex flex-col gap-1.5 text-sm">
                {selectedSeats.map((seat) => {
                  const tier = data.tiers.find((t) => t.id === seat.tierId);
                  return (
                    <li key={seat.id} className="flex items-center justify-between">
                      <span>
                        {seatText(seat.rowLabel, seat.number)}{" "}
                        <span className="text-muted">· {tier?.name}</span>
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
            <p className="mt-4 flex justify-between border-t border-edge pt-3 text-sm font-semibold">
              <span>Total</span>
              <span>{formatCents(totalCents)}</span>
            </p>
            <button
              type="button"
              className="btn-primary mt-4 w-full"
              disabled={selectedSeats.length === 0}
              onClick={() => {
                setSubmitError(null);
                setStep("checkout");
              }}
            >
              Continue
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
