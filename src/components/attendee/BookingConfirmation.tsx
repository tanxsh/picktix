"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatCents, formatEventDate } from "@/lib/format";
import type { BookingJson } from "@/lib/eventApi";

export default function BookingConfirmation({ code }: { code: string }) {
  const [booking, setBooking] = useState<BookingJson | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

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

  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-12">
        <p className="banner-warning">No booking found for code {code}.</p>
        <Link href="/booking" className="btn-secondary mt-6">
          Try another code
        </Link>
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
      <p className="banner-success">Booking confirmed — this was a demo payment, no real charge.</p>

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
          {formatEventDate(booking.event.date)} · {booking.event.venue}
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

      <div className="mt-6 flex justify-center gap-3">
        <Link href="/events" className="btn-secondary">
          Browse more events
        </Link>
        <Link href="/booking" className="btn-secondary">
          Look up another booking
        </Link>
      </div>
    </div>
  );
}
