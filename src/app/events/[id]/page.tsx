import { Suspense } from "react";
import SeatMapView from "@/components/attendee/SeatMapView";

export const metadata = {
  title: "Pick your seats",
};

export default function EventSeatsPage({
  params,
}: PageProps<"/events/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-4xl px-6 py-12 text-sm text-muted">Loading…</div>
      }
    >
      <SeatMapLoader params={params} />
    </Suspense>
  );
}

async function SeatMapLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SeatMapView eventId={id} />;
}
