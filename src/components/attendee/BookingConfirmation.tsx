"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ConfirmDialog from "@/components/organizer/ConfirmDialog";
import EventDate from "@/components/EventDate";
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
      <h1 className="text-3xl font-bold tracking-tight">Your booking</h1>
      {showConfirmed ? (
        <p className="banner-success mt-4">
          Booking confirmed — this was a demo payment, no real charge.
        </p>
      ) : null}

      <div className="card mt-6 text-center">
        <p className="text-sm font-medium text-muted">Booking code</p>
        <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-accent">
          {booking.code}
        </p>
        <p className="mt-2 text-sm text-muted">Keep this code to look up your booking later.</p>
      </div>

      <div className="card mt-4">
        <h2 className="text-lg font-semibold tracking-tight">{booking.event.title}</h2>
        <p className="mt-1 text-sm text-muted">
          <EventDate iso={booking.event.date} /> · {booking.event.venue}
        </p>
        <p className="mt-1 text-sm text-muted">
          Booked by {booking.name} · {booking.email}
        </p>

        <h3 className="mt-5 text-sm font-semibold">Your seats</h3>
        <ul className="mt-2 flex flex-col gap-3 text-sm">
          {booking.tiers.map((tier) => (
            <li key={tier.name} className="flex items-start justify-between gap-4">
              <div>
                <span className="font-medium">{tier.name}</span>{" "}
                <span className="text-muted">{formatCents(tier.priceCents)} each</span>
                <p className="mt-1 font-mono text-xs text-muted">
                  {tier.seats.map((seat) => `${seat.rowLabel}${seat.number}`).join(", ")}
                </p>
              </div>
              <span className="text-muted">
                {formatCents(tier.priceCents * tier.seats.length)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex justify-between border-t border-edge pt-3 text-base font-semibold">
          <span>Total paid</span>
          <span>{formatCents(booking.totalCents)}</span>
        </p>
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
