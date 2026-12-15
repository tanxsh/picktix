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

export interface EventFieldErrors {
  [field: string]: string;
}
