"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-24 text-center">
      <p className="tabular text-7xl text-accent" aria-hidden="true">
        ∅
      </p>
      <h1 className="mt-4 font-display text-4xl tracking-tight">
        Something went wrong
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
        An unexpected error occurred. Please try again — your data is safe.
        {error.digest ? (
          <span className="mt-1 block text-xs text-muted">Reference: {error.digest}</span>
        ) : null}
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" className="btn-primary" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Home
        </Link>
      </div>
    </div>
  );
}
