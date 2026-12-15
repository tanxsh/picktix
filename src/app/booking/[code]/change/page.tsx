import { Suspense } from "react";
import ChangeSeatsView from "@/components/attendee/ChangeSeatsView";

export const metadata = {
  title: "Change seats",
};

export default function ChangeSeatsPage({
  params,
}: PageProps<"/booking/[code]/change">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl px-6 py-12 text-sm text-muted">Loading…</div>
      }
    >
      <ChangeSeatsLoader params={params} />
    </Suspense>
  );
}

async function ChangeSeatsLoader({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ChangeSeatsView code={code} />;
}
