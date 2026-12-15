export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="h-9 w-72 animate-pulse rounded-sm bg-surface-3" aria-hidden="true" />
      <div className="mt-3 h-4 w-56 animate-pulse rounded-sm bg-surface-3" aria-hidden="true" />
      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <div className="flex-1 rounded-md border border-edge bg-surface-1 p-6">
          <div
            className="mx-auto h-8 w-3/5 animate-pulse rounded-b-[999px] bg-surface-3"
            aria-hidden="true"
          />
          <div className="mt-8 flex flex-col items-center gap-1.5" aria-hidden="true">
            {[8, 12, 12, 16, 16].map((count, row) => (
              <div key={row} className="flex gap-1.5">
                {Array.from({ length: count }, (_, i) => (
                  <div
                    key={i}
                    className="h-5 w-5 rounded-t-[5px] bg-surface-3 sm:h-6 sm:w-6"
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="hidden w-full shrink-0 lg:block lg:w-80">
          <div className="rounded-md border border-edge bg-surface-1 p-5">
            <div className="h-5 w-24 animate-pulse rounded-sm bg-surface-3" aria-hidden="true" />
            <div className="mt-3 h-3 w-full animate-pulse rounded-sm bg-surface-3" aria-hidden="true" />
            <div className="mt-2 h-3 w-2/3 animate-pulse rounded-sm bg-surface-3" aria-hidden="true" />
            <div
              className="mt-6 h-11 w-full animate-pulse rounded-sm bg-surface-3"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
      <p className="mt-6 text-sm text-muted" role="status">
        Loading the seat map…
      </p>
    </div>
  );
}
