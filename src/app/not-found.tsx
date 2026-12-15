import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-24 text-center">
      <p className="tabular text-7xl text-accent">404</p>
      <h1 className="mt-4 font-display text-4xl tracking-tight">Page not found</h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
        The page you are looking for does not exist or has moved.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn-primary">
          Home
        </Link>
        <Link href="/events" className="btn-secondary">
          Browse events
        </Link>
      </div>
    </div>
  );
}
