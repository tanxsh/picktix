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
        <div className="mx-auto w-full max-w-4xl px-6 py-16 sm:py-24">
          <p className="pill">Pick a seat. Pay. Go.</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
            Book your spot at the show with <span className="text-accent">PickTix</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
            Attendees pick seats on a visual seat map, check out with a dummy
            payment, and get a booking code instantly. Organizers create events
            from preset seating plans and set their own tier prices.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <div className="card border-accent">
              <h2 className="text-xl font-semibold tracking-tight">For attendees</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Browse upcoming events, choose your seat from the map, and get a
                booking code instantly.
              </p>
              <Link href="/events" className="btn-primary mt-5">
                Browse events
              </Link>
            </div>
            <div className="card">
              <h2 className="text-xl font-semibold tracking-tight">For organizers</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Create an event on a Theatre, Arena, or Concert hall seating plan
                and set prices per tier.
              </p>
              <Link href="/organizer" className="btn-secondary mt-5">
                Open organizer
              </Link>
            </div>
          </div>

          <p className="mt-8 text-sm text-muted">
            Have a booking code?{" "}
            <Link href="/booking" className="font-medium text-accent hover:underline">
              Look up your booking
            </Link>
          </p>
        </div>
      </section>

      <section aria-labelledby="how-it-works" className="mx-auto w-full max-w-4xl px-6 py-14">
        <h2 id="how-it-works" className="text-2xl font-bold tracking-tight">
          How it works
        </h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {HOW_IT_WORKS.map((step) => (
            <div key={step.step} className="card">
              <p
                className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-bold text-accent"
                aria-hidden="true"
              >
                {step.step}
              </p>
              <h3 className="mt-3 text-base font-semibold tracking-tight">{step.title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="coming-up" className="mx-auto w-full max-w-4xl px-6 pb-16">
        <h2 id="coming-up" className="text-2xl font-bold tracking-tight">
          Coming up
        </h2>
        <Suspense
          fallback={
            <p className="mt-4 text-sm text-muted">Loading upcoming events…</p>
          }
        >
          <ComingUp />
        </Suspense>
      </section>
    </>
  );
}
