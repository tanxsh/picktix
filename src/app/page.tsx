import Link from "next/link";

export default function Home() {
  return (
    <section className="hero">
      <div className="mx-auto w-full max-w-4xl px-6 py-20 sm:py-28">
        <p className="pill">Pick a seat. Pay. Go.</p>
        <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          Book your spot at the show with <span className="text-accent">PickTix</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
          Attendees pick seats on a visual seat map, check out with a dummy
          payment, and get a booking code instantly. Organizers create events
          from preset seating plans and set their own tier prices.
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          <article className="card">
            <h2 className="text-xl font-semibold tracking-tight">For attendees</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Browse upcoming events, choose your seat from the map, and get a
              booking code. Booking and seat selection arrive in an upcoming
              step.
            </p>
            <p className="mt-4">
              <span className="pill">Coming soon</span>
            </p>
          </article>
          <Link
            href="/organizer"
            className="card"
            aria-label="Open the organizer dashboard"
          >
            <h2 className="text-xl font-semibold tracking-tight">For organizers</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Create an event on a Theatre, Arena, or Concert hall seating plan
              and set prices per tier.
            </p>
            <p className="mt-4 font-medium text-accent">
              Open organizer →
            </p>
          </Link>
        </div>
      </div>
    </section>
  );
}
