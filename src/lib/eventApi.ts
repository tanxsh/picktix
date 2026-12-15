import type { SeatingPlanId } from "./seatingPlans";

export interface EventTierJson {
  id: string;
  name: string;
  priceCents: number;
  seatCount: number;
  seatsSold: number;
}

export interface EventJson {
  id: string;
  title: string;
  venue: string;
  date: string;
  seatingPlan: SeatingPlanId;
  tiers: EventTierJson[];
  totalSeats: number;
  seatsSold: number;
}

export interface SeatJson {
  id: string;
  rowLabel: string;
  number: number;
  tierId: string;
  taken: boolean;
}

export interface EventSeatsJson {
  id: string;
  title: string;
  venue: string;
  date: string;
  seatingPlan: SeatingPlanId;
  tiers: EventTierJson[];
  seats: SeatJson[];
}

export interface BookingSeatJson {
  id: string;
  rowLabel: string;
  number: number;
  tierName: string;
}

export interface BookingJson {
  code: string;
  name: string;
  email: string;
  totalCents: number;
  event: {
    id: string;
    title: string;
    venue: string;
    date: string;
  };
  tiers: {
    name: string;
    priceCents: number;
    seats: { id: string; rowLabel: string; number: number; inBooking: boolean }[];
  }[];
}

export interface EventFieldErrors {
  [field: string]: string;
}
