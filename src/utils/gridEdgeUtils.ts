import { GridEdgeMode, PageGridConfig } from "../types";

export const DEFAULT_EDGE_ADD_COLUMNS = 12;
export const DEFAULT_EDGE_ADD_ROWS = 4;
export const DEFAULT_MIN_COLUMNS = 1;
export const DEFAULT_MIN_ROWS = 1;
export const DEFAULT_MAX_COLUMNS = 500;
export const DEFAULT_MAX_ROWS = 500;

export interface EdgeGrowthSettings {
  mode: GridEdgeMode;
  addColumns: number;
  addRows: number;
  minColumns: number;
  minRows: number;
  maxColumns: number;
  maxRows: number;
}

type EdgeGrowthConfig = Partial<
  Pick<
    PageGridConfig,
    "edgeMode" | "edgeAddColumns" | "edgeAddRows" | "minColumns" | "minRows" | "maxColumns" | "maxRows"
  >
>;

const _sanitizeCount = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : fallback;

/** Edge-growth settings with defaults applied; invalid or missing values fall back to defaults. */
export function resolveEdgeGrowth(config?: EdgeGrowthConfig | null): EdgeGrowthSettings {
  const minColumns = Math.max(1, _sanitizeCount(config?.minColumns, DEFAULT_MIN_COLUMNS));
  const minRows = Math.max(1, _sanitizeCount(config?.minRows, DEFAULT_MIN_ROWS));
  const maxColumns = Math.max(minColumns, _sanitizeCount(config?.maxColumns, DEFAULT_MAX_COLUMNS));
  const maxRows = Math.max(minRows, _sanitizeCount(config?.maxRows, DEFAULT_MAX_ROWS));

  return {
    mode: config?.edgeMode === "fixed" ? "fixed" : "expand",
    addColumns: _sanitizeCount(config?.edgeAddColumns, DEFAULT_EDGE_ADD_COLUMNS),
    addRows: _sanitizeCount(config?.edgeAddRows, DEFAULT_EDGE_ADD_ROWS),
    minColumns,
    minRows,
    maxColumns,
    maxRows,
  };
}

/** True when a cell is within one cell of the grid's right/bottom edge, i.e. the grid may need to grow. */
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

/** Whether a move near the edge should be committed mid-drag so the grid can grow. Never in fixed mode. */
export function shouldCommitAtEdge(
  layout: { x: number; y: number; w: number; h: number },
  grid: { totalCols: number; totalRows: number },
  growth: EdgeGrowthSettings
): boolean {
  if (growth.mode === "fixed") return false;
  return isCellNearGridEdge({ ...layout, ...grid });
}

/** Grid size after placing a cell: grows (never shrinks) by the configured amount when the cell reaches an edge. */
export function calculateEdgeGrowth(params: {
  layout: { x: number; y: number; w: number; h: number };
  columns: number;
  rows: number;
  growth: EdgeGrowthSettings;
}): { columns: number; rows: number; didGrow: boolean } {
  const { layout, columns, rows, growth } = params;
  if (growth.mode === "fixed") return { columns, rows, didGrow: false };

  const right = layout.x + layout.w;
  const bottom = layout.y + layout.h;
  const rawColumns = right >= columns - 1 ? Math.max(columns, right + growth.addColumns) : columns;
  const rawRows = bottom >= rows - 1 ? Math.max(rows, bottom + growth.addRows) : rows;
  const nextColumns = Math.min(growth.maxColumns, Math.max(growth.minColumns, rawColumns));
  const nextRows = Math.min(growth.maxRows, Math.max(growth.minRows, rawRows));
  return { columns: nextColumns, rows: nextRows, didGrow: nextColumns > columns || nextRows > rows };
}
