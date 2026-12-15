export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="h-8 w-48 animate-pulse rounded bg-edge" aria-hidden="true" />
      <div className="mt-2 h-4 w-64 animate-pulse rounded bg-edge" aria-hidden="true" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-5 w-3/4 rounded bg-edge" aria-hidden="true" />
            <div className="mt-3 h-3 w-1/2 rounded bg-edge" aria-hidden="true" />
            <div className="mt-2 h-3 w-1/3 rounded bg-edge" aria-hidden="true" />
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted" role="status">
        Loading events…
      </p>
    </div>
  );
}
