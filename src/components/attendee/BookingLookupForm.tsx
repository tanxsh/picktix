"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface BookingLookupFormProps {
  cancelledCode: string | null;
}

export default function BookingLookupForm({ cancelledCode }: BookingLookupFormProps) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mx-auto w-full max-w-md px-6 py-12">
      <p className="tracked-label">My booking</p>
      <h1 className="mt-2 font-display text-4xl tracking-tight">Find your booking</h1>
      <p className="mt-2 text-sm text-muted">
        Enter the booking code from your confirmation.
      </p>
      {cancelledCode ? (
        <p className="banner-success mt-6">
          Booking {cancelledCode} was cancelled and its seats were released.
        </p>
      ) : null}
      <form
        className="card mt-8 flex flex-col gap-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = code.trim().toUpperCase();
          if (trimmed.length === 0) {
            setError("Enter a booking code");
            return;
          }
          router.push(`/booking/${encodeURIComponent(trimmed)}`);
        }}
        noValidate
      >
        <div>
          <label htmlFor="code" className="field-label">
            Booking code
          </label>
          <input
            id="code"
            className="field-input tabular uppercase"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError(null);
            }}
            placeholder="PT-ABCD1234"
          />
          {error ? <p className="field-error">{error}</p> : null}
        </div>
        <button type="submit" className="btn-primary">
          Look up booking
        </button>
      </form>
    </div>
  );
}
