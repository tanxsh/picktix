export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <div className="h-9 w-56 animate-pulse rounded-sm bg-surface-3" aria-hidden="true" />
      <div className="mt-3 h-4 w-64 animate-pulse rounded-sm bg-surface-3" aria-hidden="true" />
      <div className="mt-8 flex flex-col gap-4" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="ticket-notch flex items-stretch overflow-hidden rounded-md border border-edge bg-surface-1"
          >
            <div className="hidden w-28 shrink-0 border-r border-dashed border-edge-strong bg-surface-2 md:block" />
            <div className="flex w-16 shrink-0 border-r border-edge bg-surface-2" />
            <div className="flex-1 p-5">
              <div className="h-3 w-24 animate-pulse rounded-sm bg-surface-3" />
              <div className="mt-3 h-6 w-2/3 animate-pulse rounded-sm bg-surface-3" />
              <div className="mt-2 h-3 w-1/3 animate-pulse rounded-sm bg-surface-3" />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted" role="status">
        Loading events…
      </p>
    </div>
  );
}
