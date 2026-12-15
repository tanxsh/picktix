export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="h-8 w-72 animate-pulse rounded bg-edge" aria-hidden="true" />
      <div className="mt-2 h-4 w-56 animate-pulse rounded bg-edge" aria-hidden="true" />
      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 rounded-2xl border border-edge bg-surface p-6">
          <div className="mx-auto h-4 w-3/5 animate-pulse rounded-full bg-edge" aria-hidden="true" />
          <div className="mt-8 flex flex-col items-center gap-1.5" aria-hidden="true">
            {[8, 12, 12, 16, 16].map((count, row) => (
              <div key={row} className="flex gap-1.5">
                {Array.from({ length: count }, (_, i) => (
                  <div key={i} className="h-6 w-6 rounded-md bg-edge sm:h-7 sm:w-7" />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="w-full shrink-0 lg:w-72">
          <div className="card animate-pulse">
            <div className="h-5 w-24 rounded bg-edge" aria-hidden="true" />
            <div className="mt-3 h-3 w-full rounded bg-edge" aria-hidden="true" />
            <div className="mt-2 h-3 w-2/3 rounded bg-edge" aria-hidden="true" />
            <div className="mt-6 h-10 w-full rounded-full bg-edge" aria-hidden="true" />
          </div>
        </div>
      </div>
      <p className="mt-6 text-sm text-muted" role="status">
        Loading the seat map…
      </p>
    </div>
  );
}
