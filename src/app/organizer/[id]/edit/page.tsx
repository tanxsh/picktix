import { Suspense } from "react";
import EditEventForm from "@/components/organizer/EditEventForm";

export const metadata = {
  title: "Edit event",
};

export default function EditEventPage({
  params,
}: PageProps<"/organizer/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-3xl px-6 py-12 text-sm text-muted">
          Loading…
        </div>
      }
    >
      <EditEventLoader params={params} />
    </Suspense>
  );
}

async function EditEventLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditEventForm id={id} />;
}
