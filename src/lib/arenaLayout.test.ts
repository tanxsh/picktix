import { describe, expect, it } from "vitest";
import {
  arenaCanvasGeometry,
  arenaRingCellCount,
  arenaRingCells,
  arenaRingOriginPx,
  arenaRingSize,
  arenaRowLabelBadge,
  arenaSeatPixelPosition,
  arenaSpreadCell,
  ARENA_CELL_PX,
  ARENA_SEAT_PX,
  ARENA_STAGE_CELLS,
} from "./arenaLayout";

const RINGS = 7;

describe("arenaRingCells", () => {
  it("gives every ring the right number of unique cells", () => {
    const expected = [20, 28, 36, 44, 52, 60, 68];
    for (let k = 0; k < RINGS; k += 1) {
      const cells = arenaRingCells(k);
      expect(cells).toHaveLength(expected[k]);
      expect(arenaRingCellCount(k)).toBe(expected[k]);
      expect(new Set(cells.map((c) => `${c.col}:${c.row}`)).size).toBe(cells.length);
    }
  });

  it("walks clockwise: consecutive seats are adjacent and the loop closes", () => {
    for (let k = 0; k < RINGS; k += 1) {
      const cells = arenaRingCells(k);
      for (let i = 0; i < cells.length; i += 1) {
        const a = cells[i];
        const b = cells[(i + 1) % cells.length];
        const distance = Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
        expect(distance).toBe(1);
      }
    }
  });

  it("places ring k fully outside ring k-1 with no shared cells", () => {
    const outermost = arenaRingSize(RINGS - 1);
    const originOf = (k: number) => ({
      col: (outermost.width - arenaRingSize(k).width) / 2,
      row: (outermost.height - arenaRingSize(k).height) / 2,
    });
    for (let k = 1; k < RINGS; k += 1) {
      const innerSize = arenaRingSize(k - 1);
      const innerOrigin = originOf(k - 1);
      const innerCells = new Set(
        arenaRingCells(k - 1).map(
          (c) => `${innerOrigin.col + c.col}:${innerOrigin.row + c.row}`,
        ),
      );
      const outerOrigin = originOf(k);
      for (const cell of arenaRingCells(k)) {
        const abs = `${outerOrigin.col + cell.col}:${outerOrigin.row + cell.row}`;
        expect(innerCells.has(abs)).toBe(false);
        const insideInner =
          cell.col > 0 &&
          cell.col < innerSize.width - 1 &&
          cell.row > 0 &&
          cell.row < innerSize.height - 1;
        expect(insideInner).toBe(false);
      }
      expect(arenaRingSize(k).width).toBeGreaterThan(innerSize.width);
    }
  });

  it("never places a ring cell inside the stage", () => {
    const geometry = arenaCanvasGeometry(RINGS);
    const stage = geometry.stage;
    for (let k = 0; k < RINGS; k += 1) {
      const origin = arenaRingOriginPx(k, RINGS);
      for (const cell of arenaRingCells(k)) {
        const x = origin.x + cell.col * ARENA_CELL_PX;
        const y = origin.y + cell.row * ARENA_CELL_PX;
        const insideStage =
          x + ARENA_CELL_PX > stage.x &&
          x < stage.x + stage.width &&
          y + ARENA_CELL_PX > stage.y &&
          y < stage.y + stage.height;
        expect(insideStage).toBe(false);
      }
    }
    expect(ARENA_STAGE_CELLS.width).toBe(6);
    expect(ARENA_STAGE_CELLS.height).toBe(2);
  });
});

describe("arenaSpreadCell", () => {
  it("returns the identity mapping when the row fills the ring", () => {
    for (let k = 0; k < RINGS; k += 1) {
      const count = arenaRingCellCount(k);
      for (let i = 0; i < count; i += 1) {
        const cell = arenaSpreadCell(k, i, count);
        expect(cell).toEqual(arenaRingCells(k)[i]);
      }
    }
  });

  it("spreads a shorter old-layout row evenly and uniquely, clockwise", () => {
    const cells = arenaSpreadRow(0, 10);
    expect(new Set(cells.map((c) => `${c.col}:${c.row}`)).size).toBe(10);
    expect(cells[0]).toEqual(arenaRingCells(0)[0]);
    for (let i = 1; i < cells.length; i += 1) {
      const ringCells = arenaRingCells(0);
      const from = ringCells.findIndex((c) => sameCell(c, cells[i - 1]));
      const to = ringCells.findIndex((c) => sameCell(c, cells[i]));
      expect(to).toBeGreaterThan(from);
    }
  });
});

function arenaSpreadRow(ringIndex: number, count: number) {
  return Array.from({ length: count }, (_, i) => arenaSpreadCell(ringIndex, i, count));
}

function sameCell(a: { col: number; row: number }, b: { col: number; row: number }) {
  return a.col === b.col && a.row === b.row;
}

describe("arenaSeatPixelPosition", () => {
  it("keeps every seat of the new plan inside the canvas and off the stage", () => {
    const geometry = arenaCanvasGeometry(RINGS);
    for (let k = 0; k < RINGS; k += 1) {
      const count = arenaRingCellCount(k);
      for (let i = 0; i < count; i += 1) {
        const p = arenaSeatPixelPosition(k, i, count, RINGS);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.x + ARENA_SEAT_PX).toBeLessThanOrEqual(geometry.width);
        expect(p.y + ARENA_SEAT_PX).toBeLessThanOrEqual(geometry.height);
        const overlapsStage =
          p.x + ARENA_SEAT_PX > geometry.stage.x &&
          p.x < geometry.stage.x + geometry.stage.width &&
          p.y + ARENA_SEAT_PX > geometry.stage.y &&
          p.y < geometry.stage.y + geometry.stage.height;
        expect(overlapsStage).toBe(false);
      }
    }
  });

  it("leaves a gutter of at least 16px between consecutive rings", () => {
    for (let k = 1; k < RINGS; k += 1) {
      const inner = arenaRingOriginPx(k - 1, RINGS);
      const outer = arenaRingOriginPx(k, RINGS);
      const inset = (ARENA_CELL_PX - ARENA_SEAT_PX) / 2;
      const gapTop = inner.y + inset - (outer.y + inset + ARENA_SEAT_PX);
      expect(gapTop).toBeGreaterThanOrEqual(16);
      const gapLeft = inner.x + inset - (outer.x + inset + ARENA_SEAT_PX);
      expect(gapLeft).toBeGreaterThanOrEqual(16);
    }
  });
});

describe("arenaRowLabelBadge", () => {
  it("never intersects any seat box or the stage", () => {
    const geometry = arenaCanvasGeometry(RINGS);
    for (let k = 0; k < RINGS; k += 1) {
      const badge = arenaRowLabelBadge(k, RINGS);
      expect(badge.x).toBeGreaterThanOrEqual(0);
      expect(badge.y).toBeGreaterThanOrEqual(0);
      expect(badge.x + badge.width).toBeLessThanOrEqual(geometry.width);
      expect(badge.y + badge.height).toBeLessThanOrEqual(geometry.height);
      const overlapsStage =
        badge.x + badge.width > geometry.stage.x &&
        badge.x < geometry.stage.x + geometry.stage.width &&
        badge.y + badge.height > geometry.stage.y &&
        badge.y < geometry.stage.y + geometry.stage.height;
      expect(overlapsStage).toBe(false);
      for (let ring = 0; ring < RINGS; ring += 1) {
        const count = arenaRingCellCount(ring);
        for (let i = 0; i < count; i += 1) {
          const p = arenaSeatPixelPosition(ring, i, count, RINGS);
          const overlapsSeat =
            badge.x + badge.width > p.x &&
            badge.x < p.x + ARENA_SEAT_PX &&
            badge.y + badge.height > p.y &&
            badge.y < p.y + ARENA_SEAT_PX;
          expect(overlapsSeat).toBe(false);
        }
      }
    }
  });

  it("sits on the vertical centre line above its ring", () => {
    const geometry = arenaCanvasGeometry(RINGS);
    for (let k = 0; k < RINGS; k += 1) {
      const badge = arenaRowLabelBadge(k, RINGS);
      expect(badge.x + badge.width / 2).toBe(geometry.centreX);
      const ringTopSeatTop =
        arenaRingOriginPx(k, RINGS).y + (ARENA_CELL_PX - ARENA_SEAT_PX) / 2;
      expect(badge.y + badge.height).toBeLessThanOrEqual(ringTopSeatTop);
      expect(badge.y).toBeLessThan(ringTopSeatTop);
    }
  });
});
