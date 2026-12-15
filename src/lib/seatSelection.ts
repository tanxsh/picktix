import type { SeatJson } from "./eventApi";

export function reconcileSelection(
  selected: string[],
  seats: SeatJson[],
  ownIds?: Set<string>,
): string[] {
  const own = ownIds ?? new Set<string>();
  const selectable = new Set(
    seats.filter((seat) => !seat.taken || own.has(seat.id)).map((seat) => seat.id),
  );
  return selected.filter((id) => selectable.has(id));
}
