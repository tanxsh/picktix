import type { SeatJson } from "./eventApi";

export function reconcileSelection(selected: string[], seats: SeatJson[]): string[] {
  const available = new Set(seats.filter((seat) => !seat.taken).map((seat) => seat.id));
  return selected.filter((id) => available.has(id));
}
