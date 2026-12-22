import React from "react";
import { CellLayout } from "../../../../types";

export const CELL_MUI_STYLES = {
  // Category Pill Buttons (Insert zone, expand code, etc.)
  chipButton: {
    textTransform: "none" as const,
    fontWeight: 500,
    fontSize: "0.78rem",
    fontFamily: "inherit",
    borderRadius: "8px",
    padding: "3px 12px",
    minWidth: "auto",
    lineHeight: 1.5,
    backgroundColor: "var(--nb-bg-hover)",
    color: "var(--nb-text-heading)",
    boxShadow: "none",
    "&:hover": {
      backgroundColor: "var(--cell-bg-chip-hover)",
      color: "var(--cell-text-dark)",
      boxShadow: "none",
    },
  },

  // Tiny Action Pill (e.g., Copy Code / Copy Error)
  miniPillButton: {
    textTransform: "uppercase" as const,
    fontSize: "0.65rem",
    fontWeight: 600,
    borderRadius: "9999px",
    padding: "2px 10px",
    minWidth: "auto",
    backgroundColor: "var(--nb-bg-hover)",
    color: "var(--nb-text-secondary)",
    boxShadow: "none",
    "&:hover": {
      backgroundColor: "var(--cell-bg-chip-hover)",
      color: "var(--cell-text-dark)",
      boxShadow: "none",
    },
  },

  // Circular Ghost Icon Buttons (Up, Down, Visibility, Delete)
  circularIconButton: {
    width: 28,
    height: 28,
    borderRadius: "9999px",
    backgroundColor: "var(--nb-bg-hover)",
    color: "var(--nb-text-heading)",
    transition: "all 0.15s ease",
    "&:hover": {
      backgroundColor: "var(--cell-bg-chip-hover)",
      color: "var(--cell-text-dark)",
    },
    "&.Mui-disabled": {
      opacity: 0.25,
      color: "var(--nb-text-subtle)",
      backgroundColor: "var(--cell-border-subtle)",
    },
  },

  // Primary Run Play Button (Matching Tag Button Chip Style, Flat, Seamless)
  playButton: {
    width: 44,
    height: 44,
    borderRadius: "9999px",
    backgroundColor: "var(--cell-play-bg)",
    border: "none",
    color: "var(--cell-play-fg)",
    boxShadow: "none",
    transition: "all 0.18s ease",
    "&:hover": {
      backgroundColor: "var(--cell-play-hover)",
      color: "var(--nb-text-primary)",
      transform: "scale(1.04)",
    },
    "&:active": {
      transform: "scale(0.96)",
    },
    "&.Mui-disabled": {
      opacity: 0.5,
      color: "var(--nb-text-muted)",
    },
  },
};

/**
 * Returns dynamic MUI sx overrides for the flat play/pause button states.
 * No rings or borders around the button.
 */
export function getPlayButtonStyle(
  hasRun: boolean,
  timeTaken: string | null,
  error: string | null
): Record<string, any> {
  return {};
}

/**
 * Computes gridColumn and gridRow CSS strings for 2D canvas positioning.
 */
export function calculateGridStyle(
  isGridCanvasMode?: boolean,
  layout?: CellLayout | null
): React.CSSProperties | undefined {
  if (!isGridCanvasMode || !layout) return undefined;
  return {
    gridColumn: `${layout.x + 1} / span ${Math.max(1, layout.w)}`,
    gridRow: `${layout.y + 1} / span ${Math.max(1, layout.h)}`,
    zIndex: layout.z ?? 1,
  };
}

/**
 * Returns the status dot class for the subtle status LED next to the cell index.
 */
export function getStatusDotClass(
  hasRun: boolean,
  timeTaken: string | null,
  error: string | null
): string {
  if (timeTaken === "...") {
    return "bg-[var(--cell-accent-blue)] shadow-[var(--cell-glow-blue)] animate-pulse";
  }
  if (error) {
    return "bg-[var(--cell-accent-rose)] shadow-[var(--cell-glow-rose)]";
  }
  if (hasRun) {
    return "bg-[var(--cell-accent-green)] shadow-[var(--cell-glow-green)]";
  }
  return "bg-[var(--nb-text-subtle)]";
}

/**
 * Returns the status accent bar class for YouTube Music aesthetic indicator.
 */
export function getAccentBarClass(
  hasRun: boolean,
  isActive: boolean,
  timeTaken: string | null,
  error: string | null
): string {
  if (timeTaken === "...") {
    return "bg-[var(--cell-accent-blue)] shadow-[var(--cell-glow-blue)] animate-pulse";
  }
  if (error) {
    return "bg-[var(--cell-accent-rose)] shadow-[var(--cell-glow-rose)]";
  }
  if (hasRun) {
    return "bg-[var(--cell-accent-green)] shadow-[var(--cell-glow-green)]";
  }
  if (isActive) {
    return "bg-[var(--panel-nav-accent)]";
  }
  return "bg-transparent";
}

/**
 * Registers the custom Dark Monaco theme for notebook code editing.
 */
export function defineMonacoTheme(monaco: any, options?: { codeBg?: string }): void {
  const codeBg = options?.codeBg ?? "#050505";
  monaco.editor.defineTheme("dfnb-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": codeBg,
      "editor.lineHighlightBackground": "#111111",
      "editorGutter.background": codeBg,
      "scrollbar.shadow": "#00000066",
      "scrollbarSlider.background": "#ffffff14",
      "scrollbarSlider.hoverBackground": "#ffffff26",
      "scrollbarSlider.activeBackground": "#ffffff38",
      "minimap.background": codeBg,
      "minimapSlider.background": "#ffffff14",
      "minimapSlider.hoverBackground": "#ffffff26",
      "minimapSlider.activeBackground": "#ffffff38",
    },
  });
}

/**
 * Calculates column step and row step in pixels based on container width and grid config.
 */
export function calculateGridSteps(gridWidth: number, totalCols: number, rowHeight: number, gapPx: number) {
  const colStepPx = Math.max(15, (gridWidth - (totalCols - 1) * gapPx) / totalCols) + gapPx;
  const rowStepPx = rowHeight + gapPx;
  return { colStepPx, rowStepPx };
}

/**
 * Calculates bounded 2D cell grid position (x, y) from cursor coordinates and offsets.
 */
/**
 * How far grid content has shifted relative to a container rect measured at drag start.
 * If the container itself scrolls, its rect stays fixed so the full scroll position applies;
 * if an ancestor scrolls, the rect moved with it so only the delta since drag start applies.
 */
export function calculateScrollContentOffset(params: {
  current: number;
  initial: number;
  isContainerScroller: boolean;
}): number {
  const { current, initial, isContainerScroller } = params;
  return isContainerScroller ? current : current - initial;
}

/**
 * Layout to commit on drop, or null if the notebook already holds it. Compare against what was
 * last committed (not the drag-start layout): an edge commit may already have moved the cell.
 */
export function getLayoutToCommit(
  committed: { x: number; y: number; w: number; h: number },
  final: { x: number; y: number; w: number; h: number }
): { x: number; y: number; w: number; h: number } | null {
  const isSame = committed.x === final.x && committed.y === final.y && committed.w === final.w && committed.h === final.h;
  return isSame ? null : { x: final.x, y: final.y, w: final.w, h: final.h };
}

/** True when a cell is within one cell of the grid's right/bottom edge, i.e. the grid should grow. */
export function isCellNearGridEdge(params: {
  x: number;
  y: number;
  w: number;
  h: number;
  totalCols: number;
  totalRows: number;
}): boolean {
  const { x, y, w, h, totalCols, totalRows } = params;
  return x + w >= totalCols - 1 || y + h >= totalRows - 1;
}

export function calculateCellMoveCoordinates(params: {
  clientX: number;
  clientY: number;
  gridRect: DOMRect;
  scrollLeft: number;
  scrollTop: number;
  grabOffsetX: number;
  grabOffsetY: number;
  colStepPx: number;
  rowStepPx: number;
  totalCols: number;
  totalRows: number;
  cellW: number;
  cellH: number;
}): { x: number; y: number } {
  const {
    clientX, clientY, gridRect, scrollLeft, scrollTop,
    grabOffsetX, grabOffsetY, colStepPx, rowStepPx,
    totalCols, totalRows, cellW, cellH,
  } = params;

  const relativeX = clientX - gridRect.left + scrollLeft - grabOffsetX;
  const relativeY = clientY - gridRect.top + scrollTop - grabOffsetY;

  const rawGridX = Math.round(relativeX / colStepPx);
  const rawGridY = Math.round(relativeY / rowStepPx);

  const maxX = Math.max(0, totalCols - cellW);
  const maxY = Math.max(0, totalRows - cellH);

  return {
    x: Math.min(maxX, Math.max(0, rawGridX)),
    y: Math.min(maxY, Math.max(0, rawGridY)),
  };
}

/**
 * Calculates bounded 2D cell grid size (w, h) from cursor coordinates and cell origin.
 */
export type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export function calculateCellResizeDimensions(params: {
  clientX: number;
  clientY: number;
  gridRect: DOMRect;
  scrollLeft: number;
  scrollTop: number;
  originX: number;
  originY: number;
  colStepPx: number;
  rowStepPx: number;
  totalCols: number;
}): { w: number; h: number } {
  const {
    clientX, clientY, gridRect, scrollLeft, scrollTop,
    originX, originY, colStepPx, rowStepPx, totalCols,
  } = params;

  const cellLeft = gridRect.left - scrollLeft + originX * colStepPx;
  const cellTop = gridRect.top - scrollTop + originY * rowStepPx;

  const rawGridW = Math.round((clientX - cellLeft) / colStepPx);
  const rawGridH = Math.round((clientY - cellTop) / rowStepPx);

  const maxW = totalCols - originX;

  return {
    w: Math.min(maxW, Math.max(1, rawGridW)),
    h: Math.min(100, Math.max(1, rawGridH)),
  };
}

export function calculateCellResizeLayout(params: {
  clientX: number;
  clientY: number;
  gridRect: DOMRect;
  scrollLeft: number;
  scrollTop: number;
  initialLayout: { x: number; y: number; w: number; h: number };
  direction: ResizeDirection;
  colStepPx: number;
  rowStepPx: number;
  totalCols: number;
}): { x: number; y: number; w: number; h: number } {
  const {
    clientX, clientY, gridRect, scrollLeft, scrollTop,
    initialLayout, direction, colStepPx, rowStepPx, totalCols,
  } = params;

  let { x, y, w, h } = initialLayout;
  const rightEdge = initialLayout.x + initialLayout.w;
  const bottomEdge = initialLayout.y + initialLayout.h;
  const originLeft = gridRect.left - scrollLeft;
  const originTop = gridRect.top - scrollTop;

  if (direction.includes("e")) {
    const rawW = Math.round((clientX - (originLeft + initialLayout.x * colStepPx)) / colStepPx);
    w = Math.min(totalCols - initialLayout.x, Math.max(1, rawW));
  } else if (direction.includes("w")) {
    const rawX = Math.round((clientX - originLeft) / colStepPx);
    x = Math.min(rightEdge - 1, Math.max(0, rawX));
    w = rightEdge - x;
  }

  if (direction.includes("s")) {
    const rawH = Math.round((clientY - (originTop + initialLayout.y * rowStepPx)) / rowStepPx);
    h = Math.min(100, Math.max(1, rawH));
  } else if (direction.includes("n")) {
    const rawY = Math.round((clientY - originTop) / rowStepPx);
    y = Math.min(bottomEdge - 1, Math.max(0, rawY));
    h = bottomEdge - y;
  }

  return { x, y, w, h };
}

