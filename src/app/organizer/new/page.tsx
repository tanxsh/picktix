"use client";

import Link from "next/link";
import { useState } from "react";
import {
  dollarsToCents,
  fromDateTimeLocalValue,
} from "@/lib/format";
import type { EventFieldErrors } from "@/lib/eventApi";
import {
  expandSeatingPlan,
  SEAT_TIER_NAMES,
  SEATING_PLANS,
  type SeatTierName,
  type SeatingPlanId,
} from "@/lib/seatingPlans";
import PlanPoster from "@/components/ui/PlanPoster";

const PLAN_IDS = Object.keys(SEATING_PLANS) as SeatingPlanId[];

interface PriceInputs {
  VIP: string;
  Premium: string;
  Standard: string;
}

export default function NewEventPage() {
  const [title, setTitle] = useState("");
  const [venue, setVenue] = useState("");
  const [dateTimeLocal, setDateTimeLocal] = useState("");
  const [seatingPlan, setSeatingPlan] = useState<SeatingPlanId | "">("");
  const [prices, setPrices] = useState<PriceInputs>({ VIP: "", Premium: "", Standard: "" });
  const [errors, setErrors] = useState<EventFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const [unexpectedError, setUnexpectedError] = useState<string | null>(null);

  function fieldError(field: string): string | undefined {
    return errors[field];
  }

  async function handleSubmit(formEvent: React.FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    setSubmitting(true);
    setErrors({});
    setUnexpectedError(null);
    setCreated(null);
    try {
      const tierPricesCents: Record<SeatTierName, number | null> = {
        VIP: dollarsToCents(prices.VIP),
        Premium: dollarsToCents(prices.Premium),
        Standard: dollarsToCents(prices.Standard),
      };
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          venue,
          date: fromDateTimeLocalValue(dateTimeLocal),
          seatingPlan,
          tierPricesCents,
        }),
      });
      if (response.status === 201) {
        setCreated("Event created. It is now listed for attendees.");
        setTitle("");
        setVenue("");
        setDateTimeLocal("");
        setSeatingPlan("");
        setPrices({ VIP: "", Premium: "", Standard: "" });
      } else {
        const data = (await response.json()) as { errors?: EventFieldErrors; error?: string };
        setErrors(data.errors ?? {});
        if (!data.errors) {
          setUnexpectedError(data.error ?? "Could not create the event.");
        }
      }
    } catch {
      setUnexpectedError("Could not reach the server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-12">
      <p className="tracked-label">Backstage</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
        Create event
      </h1>
      <p className="mt-2 text-sm text-muted">
        Pick a preset seating plan and set the price for each tier.
      </p>

      {created ? (
        <p className="banner-success mt-6">
          {created}{" "}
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
            placeholder="The Annual Spring Musical"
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
            placeholder="Mayer Theater"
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

        <fieldset>
          <legend className="field-label">Seating plan</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {PLAN_IDS.map((planId) => {
              const plan = SEATING_PLANS[planId];
              const expanded = expandSeatingPlan(planId);
              const selected = seatingPlan === planId;
              return (
                <button
                  type="button"
                  key={planId}
                  onClick={() => setSeatingPlan(planId)}
                  aria-pressed={selected}
                  className={`rounded-md border p-4 text-left transition-all duration-150 ${
                    selected
                      ? "border-accent bg-accent-soft"
                      : "border-edge bg-surface-2 hover:border-edge-strong"
                  }`}
                >
                  <PlanPoster plan={planId} className="h-20 w-full" />
                  <span className="mt-3 block text-sm font-medium">{plan.label}</span>
                  <span className="tabular mt-1 block text-xs text-muted">
                    {expanded.seatCount} seats · {expanded.tiers.length} tiers
                  </span>
                </button>
              );
            })}
          </div>
          {fieldError("seatingPlan") ? (
            <p className="field-error">{fieldError("seatingPlan")}</p>
          ) : null}
        </fieldset>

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
                    placeholder="85.00"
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
            {submitting ? "Saving…" : "Create event"}
          </button>
        </div>
      </form>
    </div>
  );
}
