"use client";

import { useSyncExternalStore } from "react";
import { formatEventDateTime } from "@/lib/format";

const subscribe = () => () => {};

interface EventDateProps {
  iso: string;
  className?: string;
}

export default function EventDate({ iso, className }: EventDateProps) {
  const formatted = useSyncExternalStore(
    subscribe,
    () => formatEventDateTime(iso),
    () => formatEventDateTime(iso, "UTC"),
  );
  return (
    <time dateTime={iso} className={className}>
      {formatted}
    </time>
  );
}
