"use client";

import { useSyncExternalStore } from "react";
import { formatEventPartsKey } from "@/lib/format";

const subscribe = () => () => {};

interface DateBlockProps {
  iso: string;
  className?: string;
}

export default function DateBlock({ iso, className = "" }: DateBlockProps) {
  const key = useSyncExternalStore(
    subscribe,
    () => formatEventPartsKey(iso),
    () => formatEventPartsKey(iso, "UTC"),
  );
  const [weekday, day, month] = key.split("|");
  return (
    <div
      className={`flex flex-col items-center leading-none ${className}`}
      title={`${weekday} ${month} ${day}`}
    >
      <span className="tracked-label">{weekday}</span>
      <span className="tabular mt-1 text-2xl text-foreground">{day}</span>
      <span className="tracked-label mt-1 uppercase text-accent">{month}</span>
    </div>
  );
}
