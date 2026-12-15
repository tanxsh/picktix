"use client";

import { useMemo } from "react";
import type { EventSeatsJson, SeatJson } from "@/lib/eventApi";
import { formatCents } from "@/lib/format";

const TIER_COLOURS: Record<string, string> = {
  VIP: "bg-amber-400 hover:bg-amber-500",
  Premium: "bg-violet-400 hover:bg-violet-500",
  Standard: "bg-sky-400 hover:bg-sky-500",
};

const TIER_SWATCH: Record<string, string> = {
  VIP: "bg-amber-400",
  Premium: "bg-violet-400",
  Standard: "bg-sky-400",
};

function seatColour(tierName: string): string {
  return TIER_COLOURS[tierName] ?? TIER_COLOURS.Standard;
}

function swatchColour(tierName: string): string {
  return TIER_SWATCH[tierName] ?? TIER_SWATCH.Standard;
}

export function seatText(rowLabel: string, number: number): string {
  return `${rowLabel}${number}`;
}

interface SeatMapGridProps {
  data: EventSeatsJson;
  selectedIds: string[];
  yoursIds?: string[];
  onToggleSeat: (seat: SeatJson) => void;
}

export default function SeatMapGrid({
  data,
  selectedIds,
  yoursIds = [],
  onToggleSeat,
}: SeatMapGridProps) {
  const rows = useMemo(() => {
    const byRow = new Map<string, SeatJson[]>();
    for (const seat of data.seats) {
      const row = byRow.get(seat.rowLabel) ?? [];
      row.push(seat);
      byRow.set(seat.rowLabel, row);
    }
    return [...byRow.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([rowLabel, seats]) => ({
        rowLabel,
        seats: [...seats].sort((a, b) => a.number - b.number),
      }));
  }, [data.seats]);

  const tiers = data.tiers;
  const isArena = data.seatingPlan === "ARENA";
  const isConcertHall = data.seatingPlan === "CONCERT_HALL";
  const selected = new Set(selectedIds);
  const yours = new Set(yoursIds);
  const midpoint = Math.ceil(rows.length / 2);
  const rowsAbove = isArena ? rows.slice(0, midpoint) : rows;
  const rowsBelow = isArena ? rows.slice(midpoint) : [];

  function renderRows(rowList: typeof rows) {
    return (
      <div className="flex flex-col items-center gap-1.5">
        {rowList.map((row) => {
          const center = (row.seats.length - 1) / 2;
          return (
            <div key={row.rowLabel} className="flex items-center gap-1.5">
              <span className="w-5 text-right text-[11px] font-medium text-muted">
                {row.rowLabel}
              </span>
              {row.seats.map((seat, index) => {
                const isSelected = selected.has(seat.id);
                const isYours = yours.has(seat.id);
                const curveOffset = isConcertHall
                  ? Math.pow(Math.abs(index - center), 1.6) * -0.7
                  : 0;
                const tierName = tiers.find((t) => t.id === seat.tierId)?.name ?? "";
                let style: string;
                if (seat.taken && !isYours) {
                  style =
                    "cursor-not-allowed bg-zinc-300 text-zinc-500 dark:bg-zinc-700 dark:text-zinc-500";
                } else if (isSelected && isYours) {
                  style = "bg-accent text-accent-contrast ring-2 ring-accent-strong ring-offset-1";
                } else if (isSelected) {
                  style =
                    yours.size > 0
                      ? "bg-emerald-500 text-white ring-2 ring-emerald-600 ring-offset-1"
                      : "bg-accent text-accent-contrast ring-2 ring-accent-strong ring-offset-1";
                } else if (isYours) {
                  style = "border border-dashed border-accent bg-accent-soft text-accent";
                } else {
                  style = `${seatColour(tierName)} text-white/90`;
                }
                return (
                  <button
                    key={seat.id}
                    type="button"
                    onClick={() => onToggleSeat(seat)}
                    disabled={seat.taken && !isYours}
                    aria-label={`Seat ${seatText(seat.rowLabel, seat.number)}`}
                    aria-pressed={isSelected}
                    style={
                      curveOffset !== 0 ? { transform: `translateY(${curveOffset}px)` } : undefined
                    }
                    className={`flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-semibold transition-colors sm:h-7 sm:w-7 ${style}`}
                  >
                    {seat.taken && !isYours ? "×" : seat.number}
                  </button>
                );
              })}
              <span className="w-5 text-[11px] font-medium text-muted">{row.rowLabel}</span>
            </div>
          );
        })}
      </div>
    );
  }

  function renderStage(widthClass: string) {
    return (
      <div className={`flex items-center justify-center ${widthClass}`}>
        <div className="rounded-full bg-foreground/85 px-10 py-1.5 text-center text-[11px] font-semibold tracking-[0.3em] text-background">
          STAGE
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-fit flex-col items-center gap-6">
      {renderStage("w-full")}
      <div className="flex flex-col items-center gap-1.5">{renderRows(rowsAbove)}</div>
      {isArena ? renderStage("w-2/5") : null}
      {rowsBelow.length > 0 ? (
        <div className="flex flex-col items-center gap-1.5">{renderRows(rowsBelow)}</div>
      ) : null}
      <div className="mt-2 border-t border-edge pt-4">
        <p className="text-center text-xs font-medium text-muted">Legend</p>
        <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs">
          {tiers.map((tier) => (
            <li key={tier.id} className="flex items-center gap-2">
              <span className={`h-3 w-4 rounded ${swatchColour(tier.name)}`} />
              {tier.name} {formatCents(tier.priceCents)}
            </li>
          ))}
          {yours.size > 0 ? (
            <li className="flex items-center gap-2">
              <span className="h-3 w-4 rounded border-2 border-accent bg-accent" />
              Yours (kept)
            </li>
          ) : null}
          <li className="flex items-center gap-2">
            <span className="h-3 w-4 rounded border-2 border-accent bg-surface" />
            Selected
          </li>
          {yours.size > 0 ? (
            <li className="flex items-center gap-2">
              <span className="h-3 w-4 rounded border border-dashed border-accent bg-accent-soft" />
              Yours (releasing)
            </li>
          ) : null}
          <li className="flex items-center gap-2">
            <span className="flex h-3 w-4 items-center justify-center rounded bg-zinc-300 text-[8px] font-bold text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400">
              ×
            </span>
            Taken
          </li>
        </ul>
      </div>
    </div>
  );
}
