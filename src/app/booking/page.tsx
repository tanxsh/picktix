import { Suspense } from "react";
import BookingLookupForm from "@/components/attendee/BookingLookupForm";

export const metadata = {
  title: "Find your booking",
};

export default function BookingLookupPage({ searchParams }: PageProps<"/booking">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-md px-6 py-12 text-sm text-muted">Loading…</div>
      }
    >
      <BookingLookupLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function BookingLookupLoader({
  searchParams,
}: {
  searchParams: Promise<{ cancelled?: string }>;
}) {
  const { cancelled } = await searchParams;
  return <BookingLookupForm cancelledCode={cancelled ?? null} />;
}
