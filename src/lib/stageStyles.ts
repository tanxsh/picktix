import type { SeatingPlanId } from "./seatingPlans";

export interface StageStyle {
  barWidth: string;
  barHeight: string;
  beamWidth: string;
  beamHeight: string;
}

export function stageStyle(plan: SeatingPlanId): StageStyle {
  if (plan === "ARENA") {
    return {
      barWidth: "w-full max-w-xl",
      barHeight: "h-6",
      beamWidth: "w-full",
      beamHeight: "h-16",
    };
  }
  return {
    barWidth: "w-64 sm:w-80",
    barHeight: "h-8",
    beamWidth: "w-full max-w-md",
    beamHeight: "h-12",
  };
}
