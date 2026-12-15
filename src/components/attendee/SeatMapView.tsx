"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { formatCents, formatEventDate } from "@/lib/format";
import type { EventSeatsJson, SeatJson } from "@/lib/eventApi";
import { SEATING_PLANS } from "@/lib/seatingPlans";
import { MAX_SEATS_PER_BOOKING } from "@/lib/validateBooking";
import { reconcileSelection } from "@/lib/seatSelection";

const TIER_COLOURS: Record<string, string> = {
  VIP: "bg-amber-400 hover:bg-amber-500",
  Premium: "bg-violet-400 hover:bg-violet-500",
  Standard: "bg-sky-400 hover:bg-sky-500",
};

const TIER_SWATCH: Record<string, string> = {
  VIP: "bg-amber-400",
  Premium: "bg-violet-400",
  Standard: "bg-sky-400",
};

function seatColour(tierName: string): string {
  return TIER_COLOURS[tierName] ?? TIER_COLOURS.Standard;
}

function swatchColour(tierName: string): string {
  return TIER_SWATCH[tierName] ?? TIER_SWATCH.Standard;
}

function seatText(rowLabel: string, number: number): string {
  return `${rowLabel}${number}`;
}

async function fetchSeatsJson(eventId: string): Promise<EventSeatsJson> {
  const response = await fetch(`/api/events/${eventId}/seats`, { cache: "no-store" });
  if (response.status === 404) {
    throw new EventNotFoundError();
  }
  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }
  return (await response.json()) as EventSeatsJson;
}

class EventNotFoundError extends Error {}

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

  const rows = useMemo(() => {
    if (!data) return [];
    const byRow = new Map<string, SeatJson[]>();
    for (const seat of data.seats) {
      const row = byRow.get(seat.rowLabel) ?? [];
      row.push(seat);
      byRow.set(seat.rowLabel, row);
    }
    return [...byRow.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([rowLabel, seats]) => ({
        rowLabel,
        seats: [...seats].sort((a, b) => a.number - b.number),
      }));
  }, [data]);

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
        router.push(`/booking/${booking.code}`);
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

  const tiers = data.tiers;
  const plan = SEATING_PLANS[data.seatingPlan];
  const isArena = data.seatingPlan === "ARENA";
  const isConcertHall = data.seatingPlan === "CONCERT_HALL";
  const midpoint = Math.ceil(rows.length / 2);
  const rowsAbove = isArena ? rows.slice(0, midpoint) : rows;
  const rowsBelow = isArena ? rows.slice(midpoint) : [];

  function renderRows(rowList: typeof rows) {
    return (
      <div className="flex flex-col items-center gap-1.5">
        {rowList.map((row) => {
          const center = (row.seats.length - 1) / 2;
          return (
            <div key={row.rowLabel} className="flex items-center gap-1.5">
              <span className="w-5 text-right text-[11px] font-medium text-muted">
                {row.rowLabel}
              </span>
              {row.seats.map((seat, index) => {
                const isSelected = selected.includes(seat.id);
                const curveOffset = isConcertHall
                  ? Math.pow(Math.abs(index - center), 1.6) * -0.7
                  : 0;
                const colour = seatColour(tiers.find((t) => t.id === seat.tierId)?.name ?? "");
                return (
                  <button
                    key={seat.id}
                    type="button"
                    onClick={() => toggleSeat(seat)}
                    disabled={seat.taken}
                    aria-label={`Seat ${seatText(seat.rowLabel, seat.number)}`}
                    aria-pressed={isSelected}
                    style={curveOffset !== 0 ? { transform: `translateY(${curveOffset}px)` } : undefined}
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-semibold transition-colors sm:h-7 sm:w-7 ${
                      seat.taken
                        ? "cursor-not-allowed bg-zinc-300 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-500"
                        : isSelected
                          ? "bg-accent text-accent-contrast ring-2 ring-accent-strong ring-offset-1"
                          : `${colour} text-white/90`
                    }`}
                  >
                    {seat.number}
                  </button>
                );
              })}
              <span className="w-5 text-[11px] font-medium text-muted">{row.rowLabel}</span>
            </div>
          );
        })}
      </div>
    );
  }

  function renderStage(widthClass: string) {
    return (
      <div className={`flex items-center justify-center ${widthClass}`}>
        <div className="rounded-full bg-foreground/85 px-10 py-1.5 text-center text-[11px] font-semibold tracking-[0.3em] text-background">
          STAGE
        </div>
      </div>
    );
  }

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
            {formatEventDate(data.date)} · {data.venue} · {plan.label}
          </p>
        </div>
        <Link href="/events" className="btn-secondary">
          All events
        </Link>
      </div>

      {submitError ? <p className="banner-error mt-6">{submitError}</p> : null}

      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 overflow-x-auto rounded-2xl border border-edge bg-surface p-6">
          <div className="flex min-w-fit flex-col items-center gap-6">
            {renderStage("w-full")}
            <div className="flex flex-col items-center gap-1.5">
              {renderRows(rowsAbove)}
            </div>
            {isArena ? renderStage("w-2/5") : null}
            {rowsBelow.length > 0 ? <div className="flex flex-col items-center gap-1.5">{renderRows(rowsBelow)}</div> : null}
          </div>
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
            <div className="mt-5 border-t border-edge pt-4">
              <p className="text-xs font-medium text-muted">Legend</p>
              <ul className="mt-2 flex flex-col gap-1.5 text-xs">
                {data.tiers.map((tier) => (
                  <li key={tier.id} className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className={`h-3 w-4 rounded ${swatchColour(tier.name)}`} />
                      {tier.name}
                    </span>
                    <span className="text-muted">{formatCents(tier.priceCents)}</span>
                  </li>
                ))}
                <li className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-4 rounded bg-zinc-300 dark:bg-zinc-700" />
                    Taken
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
