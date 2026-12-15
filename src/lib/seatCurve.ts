export function concertCurveOffset(index: number, seatsInRow: number): number {
  const center = (seatsInRow - 1) / 2;
  return Math.pow(Math.abs(index - center), 1.6) * -0.7;
}

export function concertRowMaxLift(seatsInRow: number): number {
  return -concertCurveOffset(0, seatsInRow);
}
