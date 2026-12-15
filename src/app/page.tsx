import { Suspense } from "react";
import Link from "next/link";
import ComingUp from "@/components/home/ComingUp";

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Pick your seats on the map",
    text: "Open an event and choose from the visual seat map — every tier and price is visible.",
  },
  {
    step: "2",
    title: "Pay with the demo checkout",
    text: "A dummy payment step confirms instantly. No card details, no real charges.",
  },
  {
    step: "3",
    title: "Manage your booking with your code",
    text: "Keep your booking code to look up the booking later, change seats, or cancel.",
  },
];

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-20 pt-24 sm:pb-28 sm:pt-32">
          <p className="tracked-label">Live events · Ticketing</p>
          <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Every seat, chosen by you.
          </h1>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/events" className="btn-primary">
              Browse events
            </Link>
            <Link href="/booking" className="btn-secondary">
              Have a booking code? Look it up
            </Link>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="coming-up"
        className="mx-auto w-full max-w-5xl px-6 pb-16 pt-6"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="coming-up" className="font-display text-3xl tracking-tight">
            Coming up
          </h2>
          <Link
            href="/events"
            className="tracked-label transition-colors duration-150 hover:text-accent"
          >
            All events →
          </Link>
        </div>
        <Suspense
          fallback={
            <p className="mt-6 text-sm text-muted">Loading upcoming events…</p>
          }
        >
          <ComingUp />
        </Suspense>
      </section>

      <section
        aria-labelledby="how-it-works"
        className="border-t border-edge bg-surface-1"
      >
        <div className="mx-auto w-full max-w-5xl px-6 py-16">
          <h2 id="how-it-works" className="font-display text-3xl tracking-tight">
            How it works
          </h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => (
              <li
                key={step.step}
                className="fade-up border-t border-edge-strong pt-5"
                style={{ animationDelay: `${index * 70}ms` }}
              >
                <p
                  aria-hidden="true"
                  className="font-display text-4xl text-accent"
                >
                  {step.step}
                </p>
                <h3 className="mt-3 text-base font-medium tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-muted">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
