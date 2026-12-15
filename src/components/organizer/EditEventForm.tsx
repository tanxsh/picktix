"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  centsToDollarInput,
  dollarsToCents,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "@/lib/format";
import type { EventFieldErrors, EventJson } from "@/lib/eventApi";
import {
  expandSeatingPlan,
  SEAT_TIER_NAMES,
  SEATING_PLANS,
  type SeatTierName,
  type SeatingPlanId,
} from "@/lib/seatingPlans";

interface PriceInputs {
  VIP: string;
  Premium: string;
  Standard: string;
}

interface EditEventFormProps {
  id: string;
}

export default function EditEventForm({ id }: EditEventFormProps) {

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [venue, setVenue] = useState("");
  const [seatingPlan, setSeatingPlan] = useState<SeatingPlanId>("THEATRE");
  const [dateTimeLocal, setDateTimeLocal] = useState("");
  const [prices, setPrices] = useState<PriceInputs>({ VIP: "", Premium: "", Standard: "" });
  const [errors, setErrors] = useState<EventFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [unexpectedError, setUnexpectedError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch(`/api/events/${id}`, { cache: "no-store" });
        if (response.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!response.ok) throw new Error(`Request failed with ${response.status}`);
        const event = (await response.json()) as EventJson;
        if (cancelled) return;
        setTitle(event.title);
        setVenue(event.venue);
        setSeatingPlan(event.seatingPlan);
        setDateTimeLocal(toDateTimeLocalValue(new Date(event.date)));
        const nextPrices: PriceInputs = { VIP: "", Premium: "", Standard: "" };
        for (const name of SEAT_TIER_NAMES) {
          const tier = event.tiers.find((t) => t.name === name);
          if (tier) nextPrices[name] = centsToDollarInput(tier.priceCents);
        }
        setPrices(nextPrices);
      } catch {
        if (!cancelled) setLoadError("Could not load this event. Is the server running?");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  function fieldError(field: string): string | undefined {
    return errors[field];
  }

  async function handleSubmit(formEvent: React.FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setSubmitting(true);
    setErrors({});
    setUnexpectedError(null);
    setSaved(null);
    try {
      const tierPricesCents: Record<SeatTierName, number | null> = {
        VIP: dollarsToCents(prices.VIP),
        Premium: dollarsToCents(prices.Premium),
        Standard: dollarsToCents(prices.Standard),
      };
      const response = await fetch(`/api/events/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          venue,
          date: fromDateTimeLocalValue(dateTimeLocal),
          tierPricesCents,
        }),
      });
      if (response.ok) {
        setSaved("Event updated.");
      } else {
        const data = (await response.json()) as { errors?: EventFieldErrors; error?: string };
        setErrors(data.errors ?? {});
        if (!data.errors) {
          setUnexpectedError(data.error ?? "Could not update the event.");
        }
      }
    } catch {
      setUnexpectedError("Could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-12 text-sm text-muted">Loading…</div>
    );
  }

  if (notFound || loadError) {
    return (
      <div className="mx-auto w-full max-w-3xl px-6 py-12">
        <p className="banner-warning">{notFound ? "Event not found." : loadError}</p>
        <Link href="/organizer" className="btn-secondary mt-6">
          Back to events
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <p className="tracked-label">Backstage</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
        Edit event
      </h1>
      <p className="mt-2 text-sm text-muted">
        The seating plan cannot be changed after creation.
      </p>

      {saved ? (
        <p className="banner-success mt-6">
          {saved}{" "}
          <Link href="/organizer" className="font-semibold underline">
            Back to events
          </Link>
        </p>
      ) : null}
      {unexpectedError ? <p className="banner-error mt-6">{unexpectedError}</p> : null}

      <form className="card mt-8 flex flex-col gap-6 p-6 sm:p-8" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="title" className="field-label">
            Title
          </label>
          <input
            id="title"
            className="field-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          {fieldError("title") ? <p className="field-error">{fieldError("title")}</p> : null}
        </div>

        <div>
          <label htmlFor="venue" className="field-label">
            Venue
          </label>
          <input
            id="venue"
            className="field-input"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
          />
          {fieldError("venue") ? <p className="field-error">{fieldError("venue")}</p> : null}
        </div>

        <div>
          <label htmlFor="date" className="field-label">
            Date and time
          </label>
          <input
            id="date"
            type="datetime-local"
            className="field-input"
            value={dateTimeLocal}
            onChange={(e) => setDateTimeLocal(e.target.value)}
          />
          {fieldError("date") ? <p className="field-error">{fieldError("date")}</p> : null}
        </div>

        <div>
          <span className="field-label">Seating plan</span>
          <p className="mt-2">
            <span className="pill">
              {SEATING_PLANS[seatingPlan].label} ({expandSeatingPlan(seatingPlan).seatCount}{" "}
              seats)
            </span>{" "}
            <span className="text-sm text-muted">Cannot be changed.</span>
          </p>
        </div>

        <fieldset>
          <legend className="field-label">Tier prices (in dollars)</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {SEAT_TIER_NAMES.map((tierName) => (
              <div key={tierName}>
                <label htmlFor={`price-${tierName}`} className="field-label">
                  {tierName}
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted">
                    $
                  </span>
                  <input
                    id={`price-${tierName}`}
                    type="number"
                    step="0.01"
                    min="0"
                    className="field-input pl-7"
                    value={prices[tierName]}
                    onChange={(e) => setPrices({ ...prices, [tierName]: e.target.value })}
                  />
                </div>
                {fieldError(`tierPricesCents.${tierName}`) ? (
                  <p className="field-error">{fieldError(`tierPricesCents.${tierName}`)}</p>
                ) : null}
              </div>
            ))}
          </div>
        </fieldset>

        <div className="flex justify-end gap-3">
          <Link href="/organizer" className="btn-secondary">
            Cancel
          </Link>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
