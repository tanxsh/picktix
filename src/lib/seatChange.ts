export interface SeatChangePlan {
  release: string[];
  claim: string[];
}

export function seatChangePlan(currentIds: string[], nextIds: string[]): SeatChangePlan {
  const next = new Set(nextIds);
  const current = new Set(currentIds);
  return {
    release: currentIds.filter((id) => !next.has(id)),
    claim: nextIds.filter((id) => !current.has(id)),
  };
}
