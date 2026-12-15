"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ConfirmDialog from "@/components/organizer/ConfirmDialog";
import EventDate from "@/components/EventDate";
import Barcode from "@/components/ui/Barcode";
import ProgressSteps from "@/components/ui/ProgressSteps";
import { formatCents } from "@/lib/format";
import type { BookingJson } from "@/lib/eventApi";

export default function BookingConfirmation({
  code,
  showConfirmed,
}: {
  code: string;
  showConfirmed: boolean;
}) {
  const router = useRouter();
  const [booking, setBooking] = useState<BookingJson | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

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
        if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        const data = (await response.json()) as BookingJson;
        if (!cancelled) {
          setBooking(data);
          setLoadError(null);
        }
      } catch {
        if (!cancelled) setLoadError("Could not load this booking. Is the server running?");
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [code]);

  async function handleCancel() {
    if (!booking) return;
    setCancelling(true);
    setCancelError(null);
    try {
      const response = await fetch(`/api/bookings/${encodeURIComponent(booking.code)}`, {
        method: "DELETE",
      });
      if (response.ok) {
        router.push(`/booking?cancelled=${encodeURIComponent(booking.code)}`);
        return;
      }
      if (response.status === 404) {
        setCancelError("This booking no longer exists.");
      } else {
        setCancelError("Could not cancel this booking. Please try again.");
      }
    } catch {
      setCancelError("Could not reach the server. Please try again.");
    } finally {
      setCancelling(false);
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-12 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Booking not found</h1>
        <p className="mt-3 text-sm text-muted">
          No booking exists for code {code}. Check the code and try again, or
          start a new booking from the events list.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/booking" className="btn-secondary">
            Look up a booking
          </Link>
          <Link href="/events" className="btn-primary">
            Browse events
          </Link>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-12">
        <p className="banner-error">{loadError}</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-12 text-sm text-muted">Loading…</div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-12">
      <p className="tracked-label">Your ticket</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
        Your booking
      </h1>
      <ProgressSteps steps={["Seats", "Details", "Confirmed"]} current={2} className="mt-4" />
      {showConfirmed ? (
        <p className="banner-success fade-up mt-6">
          Booking confirmed — this was a demo payment, no real charge.
        </p>
      ) : null}

      <div className="ticket-notch fade-up mt-6 overflow-hidden rounded-md border border-edge bg-surface-1">
        <div className="p-6 sm:p-8">
          <p className="tracked-label">Admit</p>
          <h2 className="mt-1 font-display text-3xl leading-tight tracking-tight">
            {booking.event.title}
          </h2>
          <p className="mt-2 text-sm text-muted">
            <EventDate iso={booking.event.date} /> · {booking.event.venue}
          </p>
          <p className="mt-1 text-sm text-muted">
            Booked by {booking.name} · {booking.email}
          </p>

          <h3 className="tracked-label mt-6">Your seats</h3>
          <ul className="mt-2 flex flex-col gap-4 text-sm">
            {booking.tiers.map((tier) => (
              <li key={tier.name} className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-medium">{tier.name}</span>{" "}
                  <span className="text-muted">
                    <span className="tabular">{formatCents(tier.priceCents)}</span> each
                  </span>
                  <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={`Seats in ${tier.name}`}>
                    {tier.seats.map((seat) => (
                      <li
                        key={seat.id}
                        className="tabular rounded-sm border border-edge-strong bg-surface-2 px-2 py-1 text-xs text-foreground"
                      >
                        {seat.rowLabel}
                        {seat.number}
                      </li>
                    ))}
                  </ul>
                </div>
                <span className="tabular text-muted">
                  {formatCents(tier.priceCents * tier.seats.length)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 flex items-baseline justify-between border-t border-edge pt-4">
            <span className="tracked-label">Total paid</span>
            <span className="tabular text-2xl text-accent">
              {formatCents(booking.totalCents)}
            </span>
          </p>
        </div>

        <div className="relative border-t border-dashed border-edge-strong">
          <span
            aria-hidden="true"
            className="absolute left-[-12px] top-0 h-5 w-5 -translate-y-1/2 rounded-full border border-edge bg-background"
          />
          <span
            aria-hidden="true"
            className="absolute right-[-12px] top-0 h-5 w-5 -translate-y-1/2 rounded-full border border-edge bg-background"
          />
        </div>

        <div className="flex items-center justify-between gap-6 p-6 sm:px-8">
          <div className="min-w-0">
            <p className="tracked-label">Booking code</p>
            <p className="tabular mt-1 truncate text-2xl font-semibold tracking-wider text-accent">
              {booking.code}
            </p>
            <p className="mt-1 text-xs text-muted">
              Keep this code to look up your booking later.
            </p>
          </div>
          <Barcode code={booking.code} className="h-10 w-40 shrink-0 text-foreground/80" />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={`/booking/${booking.code}/change`} className="btn-secondary">
          Change seats
        </Link>
        <button type="button" className="btn-secondary" onClick={() => {
          setCancelError(null);
          setConfirmOpen(true);
        }}>
          Cancel booking
        </button>
        <Link href="/events" className="btn-secondary">
          Browse more events
        </Link>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel booking"
        message={
          booking
            ? `Cancel booking ${booking.code}? Its seats (${booking.tiers
                .flatMap((tier) => tier.seats.map((seat) => `${seat.rowLabel}${seat.number}`))
                .join(", ")}) will be released and can be booked by anyone.`
            : ""
        }
        error={cancelError}
        confirmLabel="Cancel booking"
        busy={cancelling}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleCancel()}
      />
    </div>
  );
}
