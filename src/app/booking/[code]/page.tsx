import { Suspense } from "react";
import BookingConfirmation from "@/components/attendee/BookingConfirmation";

export const metadata = {
  title: "Your booking",
};

export default function BookingPage({
  params,
  searchParams,
}: PageProps<"/booking/[code]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl px-6 py-12 text-sm text-muted">Loading…</div>
      }
    >
      <BookingLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function BookingLoader({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const [{ code }, query] = await Promise.all([params, searchParams]);
  return <BookingConfirmation code={code} showConfirmed={query.new === "1"} />;
}
