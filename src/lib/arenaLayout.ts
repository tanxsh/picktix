export const ARENA_CELL_PX = 34;
export const ARENA_SEAT_PX = 18;
export const ARENA_PADDING_PX = 20;
export const ARENA_STAGE_CELLS = { width: 6, height: 2 } as const;
export const ARENA_RING0_CELLS = { width: 8, height: 4 } as const;
export const ARENA_STAGE_INSET_PX = 8;

export interface ArenaCell {
  col: number;
  row: number;
}

export function arenaRingSize(ringIndex: number): { width: number; height: number } {
  return {
    width: ARENA_RING0_CELLS.width + 2 * ringIndex,
    height: ARENA_RING0_CELLS.height + 2 * ringIndex,
  };
}

export function arenaRingCellCount(ringIndex: number): number {
  const { width, height } = arenaRingSize(ringIndex);
  return 2 * (width + height) - 4;
}

export function arenaRingCells(ringIndex: number): ArenaCell[] {
  const { width, height } = arenaRingSize(ringIndex);
  const cells: ArenaCell[] = [];
  for (let col = 0; col < width; col += 1) {
    cells.push({ col, row: 0 });
  }
  for (let row = 1; row <= height - 2; row += 1) {
    cells.push({ col: width - 1, row });
  }
  for (let col = width - 1; col >= 0; col -= 1) {
    cells.push({ col, row: height - 1 });
  }
  for (let row = height - 2; row >= 1; row -= 1) {
    cells.push({ col: 0, row });
  }
  return cells;
}

export function arenaSpreadCell(
  ringIndex: number,
  seatIndex: number,
  seatCount: number,
): ArenaCell {
  const cells = arenaRingCells(ringIndex);
  const count = Math.max(seatCount, 1);
  const index = Math.round((seatIndex * cells.length) / count) % cells.length;
  return cells[index];
}

export interface ArenaCanvasGeometry {
  width: number;
  height: number;
  centreX: number;
  centreY: number;
  stage: { x: number; y: number; width: number; height: number };
}

export function arenaCanvasGeometry(totalRings: number): ArenaCanvasGeometry {
  const outer = arenaRingSize(Math.max(totalRings - 1, 0));
  const width = outer.width * ARENA_CELL_PX + 2 * ARENA_PADDING_PX;
  const height = outer.height * ARENA_CELL_PX + 2 * ARENA_PADDING_PX;
  return {
    width,
    height,
    centreX: width / 2,
    centreY: height / 2,
    stage: {
      x: width / 2 - (ARENA_STAGE_CELLS.width * ARENA_CELL_PX) / 2 + ARENA_STAGE_INSET_PX,
      y: height / 2 - (ARENA_STAGE_CELLS.height * ARENA_CELL_PX) / 2 + ARENA_STAGE_INSET_PX,
      width: ARENA_STAGE_CELLS.width * ARENA_CELL_PX - 2 * ARENA_STAGE_INSET_PX,
      height: ARENA_STAGE_CELLS.height * ARENA_CELL_PX - 2 * ARENA_STAGE_INSET_PX,
    },
  };
}

export interface ArenaLabelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function arenaRowLabelBadge(
  ringIndex: number,
  totalRings: number,
): ArenaLabelBox {
  const geometry = arenaCanvasGeometry(totalRings);
  const { height } = arenaRingSize(ringIndex);
  const ringTopSeatTop =
    geometry.centreY - (height * ARENA_CELL_PX) / 2 + (ARENA_CELL_PX - ARENA_SEAT_PX) / 2;
  const width = 20;
  const badgeHeight = 14;
  return {
    x: geometry.centreX - width / 2,
    y: ringTopSeatTop - 1 - badgeHeight,
    width,
    height: badgeHeight,
  };
}

export function arenaSeatPixelPosition(
  ringIndex: number,
  seatIndex: number,
  seatCount: number,
  totalRings: number,
): { x: number; y: number } {
  const geometry = arenaCanvasGeometry(totalRings);
  const { width, height } = arenaRingSize(ringIndex);
  const cell = arenaSpreadCell(ringIndex, seatIndex, seatCount);
  const originX = geometry.centreX - (width * ARENA_CELL_PX) / 2;
  const originY = geometry.centreY - (height * ARENA_CELL_PX) / 2;
  const inset = (ARENA_CELL_PX - ARENA_SEAT_PX) / 2;
  return {
    x: originX + cell.col * ARENA_CELL_PX + inset,
    y: originY + cell.row * ARENA_CELL_PX + inset,
  };
}

export function arenaRingOriginPx(
  ringIndex: number,
  totalRings: number,
): { x: number; y: number } {
  const geometry = arenaCanvasGeometry(totalRings);
  const { width, height } = arenaRingSize(ringIndex);
  return {
    x: geometry.centreX - (width * ARENA_CELL_PX) / 2,
    y: geometry.centreY - (height * ARENA_CELL_PX) / 2,
  };
}
