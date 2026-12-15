"use client";

import { useMemo } from "react";
import type { EventSeatsJson, SeatJson } from "@/lib/eventApi";
import { formatCents } from "@/lib/format";
import { stageStyle } from "@/lib/stageStyles";
import {
  arenaCanvasGeometry,
  arenaRingOriginPx,
  arenaRowLabelBadge,
  arenaSpreadCell,
  ARENA_CELL_PX,
  ARENA_SEAT_PX,
} from "@/lib/arenaLayout";
import { concertCurveOffset, concertRowMaxLift } from "@/lib/seatCurve";
import { useEffect, useRef, useState } from "react";

interface ArenaRow {
  rowLabel: string;
  seats: SeatJson[];
}

interface RingLegendGroup {
  tier: string;
  from: string;
  to: string;
}

function ringLegendGroups(rows: ArenaRow[], tierNameOf: (seat: SeatJson) => string): RingLegendGroup[] {
  const groups: RingLegendGroup[] = [];
  for (const row of rows) {
    const tier = tierNameOf(row.seats[0]);
    const last = groups[groups.length - 1];
    if (last && last.tier === tier) {
      last.to = row.rowLabel;
    } else {
      groups.push({ tier, from: row.rowLabel, to: row.rowLabel });
    }
  }
  return groups;
}

interface ArenaCanvasProps {
  rows: ArenaRow[];
  tierNameOf: (seat: SeatJson) => string;
  seatStyle: (seat: SeatJson, isSelected: boolean, isYours: boolean) => string;
  swatchFor: (tierName: string) => string;
  selected: Set<string>;
  yours: Set<string>;
  onToggleSeat: (seat: SeatJson) => void;
}

function ArenaCanvas({
  rows,
  tierNameOf,
  seatStyle,
  swatchFor,
  selected,
  yours,
  onToggleSeat,
}: ArenaCanvasProps) {
  const totalRings = rows.length;
  const geometry = arenaCanvasGeometry(totalRings);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setScale(Math.max(0.6, Math.min(1, el.clientWidth / geometry.width)));
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [geometry.width]);

  const legendGroups = ringLegendGroups(rows, tierNameOf);

  const labels: React.JSX.Element[] = [];
  rows.forEach((row, ringIndex) => {
    const badge = arenaRowLabelBadge(ringIndex, totalRings);
    labels.push(
      <span
        key={`row-${ringIndex}`}
        className="tabular absolute flex items-center justify-center rounded-sm border border-edge bg-background text-[11px] font-semibold text-muted"
        style={{
          left: badge.x,
          top: badge.y,
          width: badge.width,
          height: badge.height,
        }}
      >
        {row.rowLabel}
      </span>,
    );
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {legendGroups.map((group) => (
          <span key={group.tier} className="flex items-center gap-1.5 text-xs text-muted">
            <span className={`h-3 w-4 rounded-sm ${swatchFor(group.tier)}`} />
            {group.from}-{group.to} {group.tier}
          </span>
        ))}
      </div>
      <div
        ref={containerRef}
        style={{ width: geometry.width * scale, height: geometry.height * scale }}
      >
        <div
          style={{
            width: geometry.width,
            height: geometry.height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
          className="relative"
        >
          {labels}
          <div
            className="absolute flex items-center justify-center rounded-md border border-edge-strong"
            style={{
              left: geometry.stage.x,
              top: geometry.stage.y,
              width: geometry.stage.width,
              height: geometry.stage.height,
              background:
                "radial-gradient(90% 120% at 50% 50%, rgba(217, 182, 106, 0.16), #131315 75%)",
              boxShadow: "0 0 70px 34px rgba(217, 182, 106, 0.07)",
            }}
          >
            <span className="text-[10px] font-semibold tracking-[0.3em] text-muted">
              STAGE
            </span>
          </div>
          {rows.map((row, ringIndex) => {
            const origin = arenaRingOriginPx(ringIndex, totalRings);
            return row.seats.map((seat, seatIndex) => {
              const cell = arenaSpreadCell(
                ringIndex,
                seatIndex,
                row.seats.length,
              );
              const isSelected = selected.has(seat.id);
              const isYours = yours.has(seat.id);
              const inset = (ARENA_CELL_PX - ARENA_SEAT_PX) / 2;
              return (
                <button
                  key={seat.id}
                  type="button"
                  onClick={() => onToggleSeat(seat)}
                  disabled={seat.taken && !isYours}
                  aria-label={`Seat ${seatText(seat.rowLabel, seat.number)}`}
                  aria-pressed={isSelected}
                  style={{
                    left: origin.x + cell.col * ARENA_CELL_PX + inset,
                    top: origin.y + cell.row * ARENA_CELL_PX + inset,
                    width: ARENA_SEAT_PX,
                    height: ARENA_SEAT_PX,
                  }}
                  className={`absolute flex items-center justify-center rounded-t-[5px] rounded-b-[2px] text-[9px] font-semibold transition-colors duration-150 ${seatStyle(
                    seat,
                    isSelected,
                    isYours,
                  )}`}
                >
                  {seat.taken && !isYours ? "×" : isSelected ? "✓" : seat.number}
                </button>
              );
            });
          })}
        </div>
      </div>
    </div>
  );
}

const TIER_COLOURS: Record<string, string> = {
  VIP: "bg-tier-vip",
  Premium: "bg-tier-premium",
  Standard: "bg-tier-standard",
};

const TIER_SWATCH: Record<string, string> = {
  VIP: "bg-tier-vip",
  Premium: "bg-tier-premium",
  Standard: "bg-tier-standard",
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

  function tierNameOf(seat: SeatJson): string {
    return tiers.find((t) => t.id === seat.tierId)?.name ?? "";
  }

  function seatStyle(seat: SeatJson, isSelected: boolean, isYours: boolean): string {
    if (seat.taken && !isYours) {
      return "cursor-not-allowed bg-surface-3 text-muted/60 shadow-inner";
    }
    if (isSelected) {
      return "bg-foreground text-background ring-2 ring-accent shadow-[0_0_12px_rgba(217,182,106,0.45)] scale-105";
    }
    if (isYours) {
      return "border border-dashed border-accent bg-accent-soft text-accent";
    }
    return `${seatColour(tierNameOf(seat))} text-background/80 hover:scale-110 hover:brightness-110 cursor-pointer`;
  }

  function renderArena() {
    return (
      <ArenaCanvas
        rows={rows}
        tierNameOf={tierNameOf}
        seatStyle={seatStyle}
        swatchFor={swatchColour}
        selected={selected}
        yours={yours}
        onToggleSeat={onToggleSeat}
      />
    );
  }

  function renderRows(rowList: typeof rows) {
    let previousTier: string | null = null;
    return (
      <div className="flex flex-col items-center gap-1.5">
        {rowList.map((row) => {
          const rowTier = tierNameOf(row.seats[0]);
          const showZoneLabel = rowTier !== previousTier;
          previousTier = rowTier;
          const letterLift = isConcertHall
            ? concertCurveOffset(0, row.seats.length)
            : 0;
          const letterStyle =
            letterLift !== 0
              ? { transform: `translateY(${letterLift}px)` }
              : undefined;
          return (
            <div key={row.rowLabel} className="contents">
              {showZoneLabel ? (
                <div
                  className="self-stretch pl-6"
                  style={
                    isConcertHall
                      ? { marginBottom: concertRowMaxLift(row.seats.length) + 4 }
                      : undefined
                  }
                >
                  <span className="text-[9px] font-medium uppercase tracking-[0.22em] text-muted/70">
                    {rowTier}
                  </span>
                </div>
              ) : null}
              <div className="flex items-center gap-1.5">
                <span
                  className="tabular w-5 text-right text-[10px] text-muted"
                  style={letterStyle}
                >
                  {row.rowLabel}
                </span>
                {row.seats.map((seat, index) => {
                  const isSelected = selected.has(seat.id);
                  const isYours = yours.has(seat.id);
                  const curveOffset = isConcertHall
                    ? concertCurveOffset(index, row.seats.length)
                    : 0;
                  let style: string;
                  if (seat.taken && !isYours) {
                    style =
                      "cursor-not-allowed bg-surface-3 text-muted/60 shadow-inner";
                  } else if (isSelected) {
                    style =
                      "bg-foreground text-background ring-2 ring-accent shadow-[0_0_12px_rgba(217,182,106,0.45)] scale-105";
                  } else if (isYours) {
                    style =
                      "border border-dashed border-accent bg-accent-soft text-accent";
                  } else {
                    style = `${seatColour(
                      tierNameOf(seat),
                    )} text-background/80 hover:scale-110 hover:brightness-110 cursor-pointer`;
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
                        curveOffset !== 0
                          ? { transform: `translateY(${curveOffset}px)` }
                          : undefined
                      }
                      className={`flex h-5 w-5 items-center justify-center rounded-t-[5px] rounded-b-[2px] text-[9px] font-semibold transition-all duration-150 sm:h-6 sm:w-6 sm:text-[10px] ${style}`}
                    >
                      {seat.taken && !isYours ? "×" : isSelected ? "✓" : seat.number}
                    </button>
                  );
                })}
                <span
                  className="tabular w-5 text-[10px] text-muted"
                  style={letterStyle}
                >
                  {row.rowLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  function renderStage(widthClass: string, withBeam: boolean) {
    const style = stageStyle(data.seatingPlan);
    return (
      <div className={`flex flex-col items-center ${widthClass}`}>
        <div
          className={`flex items-start justify-center rounded-b-[999px] border border-edge-strong bg-surface-2 pt-1 ${style.barWidth} ${style.barHeight}`}
        >
          <span className="text-[10px] font-semibold tracking-[0.3em] text-muted">
            STAGE
          </span>
        </div>
        {withBeam ? (
          <div
            aria-hidden="true"
            className={style.beamHeight + " " + style.beamWidth}
            style={{
              background:
                "radial-gradient(55% 100% at 50% 0%, rgba(217, 182, 106, 0.1), transparent 72%)",
            }}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex min-w-fit flex-col items-center gap-4">
      {isArena ? renderArena() : (
        <>
          {renderStage("w-full", true)}
          <div className="flex flex-col items-center gap-1.5">{renderRows(rows)}</div>
        </>
      )}
      <div className="mt-2 border-t border-edge pt-4">
        <p className="text-center text-xs font-medium text-muted">Legend</p>
        <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs">
          {tiers.map((tier) => (
            <li key={tier.id} className="flex items-center gap-2">
              <span className={`h-3 w-4 rounded-sm ${swatchColour(tier.name)}`} />
              {tier.name} <span className="tabular">{formatCents(tier.priceCents)}</span>
            </li>
          ))}
          {yours.size > 0 ? (
            <li className="flex items-center gap-2">
              <span className="h-3 w-4 rounded-sm border border-accent bg-accent" />
              Yours (kept)
            </li>
          ) : null}
          <li className="flex items-center gap-2">
            <span className="h-3 w-4 rounded-sm border border-accent bg-foreground shadow-[0_0_8px_rgba(217,182,106,0.5)]" />
            Selected
          </li>
          {yours.size > 0 ? (
            <li className="flex items-center gap-2">
              <span className="h-3 w-4 rounded-sm border border-dashed border-accent bg-accent-soft" />
              Yours (releasing)
            </li>
          ) : null}
          <li className="flex items-center gap-2">
            <span className="flex h-3 w-4 items-center justify-center rounded-sm bg-surface-3 text-[8px] font-bold text-muted/70">
              ×
            </span>
            Taken
          </li>
        </ul>
      </div>
    </div>
  );
}
