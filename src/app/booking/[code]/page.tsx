import { Suspense } from "react";
import BookingConfirmation from "@/components/attendee/BookingConfirmation";

export const metadata = {
  title: "Your booking",
};

export default function BookingPage({
  params,
}: PageProps<"/booking/[code]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl px-6 py-12 text-sm text-muted">Loading…</div>
      }
    >
      <BookingLoader params={params} />
    </Suspense>
  );
}

async function BookingLoader({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <BookingConfirmation code={code} />;
}
