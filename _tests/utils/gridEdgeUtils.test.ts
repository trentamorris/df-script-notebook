import assert from "node:assert/strict";
import {
  DEFAULT_EDGE_ADD_COLUMNS,
  DEFAULT_EDGE_ADD_ROWS,
  calculateEdgeGrowth,
  isCellNearGridEdge,
  resolveEdgeGrowth,
  shouldCommitAtEdge,
} from "../../src/utils/gridEdgeUtils";

declare const process: any;

const EXPAND_DEFAULTS = {
  mode: "expand" as const,
  addColumns: DEFAULT_EDGE_ADD_COLUMNS,
  addRows: DEFAULT_EDGE_ADD_ROWS,
  minColumns: 1,
  minRows: 1,
  maxColumns: 500,
  maxRows: 500,
};

// 1. resolveEdgeGrowth: undefined / null defaults to expand with 12 cols, 4 rows, min 1, max 500
assert.deepEqual(resolveEdgeGrowth(), EXPAND_DEFAULTS);
assert.deepEqual(resolveEdgeGrowth(null), EXPAND_DEFAULTS);

// 2. resolveEdgeGrowth: empty object uses defaults
assert.deepEqual(resolveEdgeGrowth({}), EXPAND_DEFAULTS);

// 3. resolveEdgeGrowth: respects valid fixed and expand settings
assert.deepEqual(resolveEdgeGrowth({ edgeMode: "fixed", edgeAddColumns: 8, edgeAddRows: 6 }), {
  ...EXPAND_DEFAULTS,
  mode: "fixed",
  addColumns: 8,
  addRows: 6,
});
assert.deepEqual(resolveEdgeGrowth({ edgeMode: "expand", edgeAddColumns: 20, edgeAddRows: 10 }), {
  ...EXPAND_DEFAULTS,
  mode: "expand",
  addColumns: 20,
  addRows: 10,
});

// 4. resolveEdgeGrowth: invalid mode falls back to expand
assert.equal(resolveEdgeGrowth({ edgeMode: "invalid" as any }).mode, "expand");

// 5. resolveEdgeGrowth: floors fractional counts
assert.deepEqual(resolveEdgeGrowth({ edgeAddColumns: 7.9, edgeAddRows: 3.1 }), {
  ...EXPAND_DEFAULTS,
  addColumns: 7,
  addRows: 3,
});

// 6. resolveEdgeGrowth: allows 0 as a valid non-negative count
assert.deepEqual(resolveEdgeGrowth({ edgeAddColumns: 0, edgeAddRows: 0 }), {
  ...EXPAND_DEFAULTS,
  addColumns: 0,
  addRows: 0,
});

// 7. resolveEdgeGrowth: negative, NaN, Infinity fall back to defaults
assert.deepEqual(resolveEdgeGrowth({ edgeAddColumns: -5, edgeAddRows: -1 }), EXPAND_DEFAULTS);
assert.deepEqual(resolveEdgeGrowth({ edgeAddColumns: Number.NaN, edgeAddRows: Number.POSITIVE_INFINITY }), EXPAND_DEFAULTS);

// 8. isCellNearGridEdge: interior cell is false
assert.equal(isCellNearGridEdge({ x: 2, y: 3, w: 4, h: 4, totalCols: 12, totalRows: 24 }), false);

// 9. isCellNearGridEdge: exact boundary (x + w === totalCols - 2 -> false, totalCols - 1 -> true)
assert.equal(isCellNearGridEdge({ x: 6, y: 0, w: 4, h: 2, totalCols: 12, totalRows: 24 }), false);
assert.equal(isCellNearGridEdge({ x: 7, y: 0, w: 4, h: 2, totalCols: 12, totalRows: 24 }), true);

// 10. isCellNearGridEdge: bottom exact boundary (y + h === totalRows - 2 -> false, totalRows - 1 -> true)
assert.equal(isCellNearGridEdge({ x: 0, y: 20, w: 2, h: 2, totalCols: 12, totalRows: 24 }), false);
assert.equal(isCellNearGridEdge({ x: 0, y: 21, w: 2, h: 2, totalCols: 12, totalRows: 24 }), true);

// 11. isCellNearGridEdge: cell extending past edge or filling grid is true
assert.equal(isCellNearGridEdge({ x: 10, y: 0, w: 5, h: 2, totalCols: 12, totalRows: 24 }), true);
assert.equal(isCellNearGridEdge({ x: 0, y: 0, w: 12, h: 24, totalCols: 12, totalRows: 24 }), true);

// 12. shouldCommitAtEdge: never commits in fixed mode, even past edge
assert.equal(
  shouldCommitAtEdge(
    { x: 11, y: 23, w: 4, h: 4 },
    { totalCols: 12, totalRows: 24 },
    { ...EXPAND_DEFAULTS, mode: "fixed" }
  ),
  false
);

// 13. shouldCommitAtEdge: in expand mode, commits only when near an edge
assert.equal(
  shouldCommitAtEdge(
    { x: 2, y: 2, w: 2, h: 2 },
    { totalCols: 12, totalRows: 24 },
    EXPAND_DEFAULTS
  ),
  false
);
assert.equal(
  shouldCommitAtEdge(
    { x: 9, y: 2, w: 2, h: 2 },
    { totalCols: 12, totalRows: 24 },
    EXPAND_DEFAULTS
  ),
  true
);

// 14. calculateEdgeGrowth: fixed mode never grows even when cell exceeds bounds
assert.deepEqual(
  calculateEdgeGrowth({
    layout: { x: 20, y: 40, w: 5, h: 5 },
    columns: 12,
    rows: 24,
    growth: { ...EXPAND_DEFAULTS, mode: "fixed" },
  }),
  { columns: 12, rows: 24, didGrow: false }
);

// 15. calculateEdgeGrowth: interior cell in expand mode does not grow
assert.deepEqual(
  calculateEdgeGrowth({
    layout: { x: 2, y: 2, w: 4, h: 4 },
    columns: 12,
    rows: 24,
    growth: EXPAND_DEFAULTS,
  }),
  { columns: 12, rows: 24, didGrow: false }
);

// 16. calculateEdgeGrowth: right edge expands columns only by configured amount
assert.deepEqual(
  calculateEdgeGrowth({
    layout: { x: 7, y: 2, w: 4, h: 4 }, // right = 11 >= 11
    columns: 12,
    rows: 24,
    growth: { ...EXPAND_DEFAULTS, addColumns: 8, addRows: 4 },
  }),
  { columns: 19, rows: 24, didGrow: true }
);

// 17. calculateEdgeGrowth: bottom edge expands rows only by configured amount
assert.deepEqual(
  calculateEdgeGrowth({
    layout: { x: 2, y: 19, w: 4, h: 4 }, // bottom = 23 >= 23
    columns: 12,
    rows: 24,
    growth: { ...EXPAND_DEFAULTS, addColumns: 12, addRows: 6 },
  }),
  { columns: 12, rows: 29, didGrow: true }
);

// 18. calculateEdgeGrowth: bottom-right corner expands both axes simultaneously
assert.deepEqual(
  calculateEdgeGrowth({
    layout: { x: 10, y: 22, w: 4, h: 4 }, // right = 14, bottom = 26
    columns: 12,
    rows: 24,
    growth: { ...EXPAND_DEFAULTS, addColumns: 10, addRows: 5 },
  }),
  { columns: 24, rows: 31, didGrow: true }
);

// 19. calculateEdgeGrowth: with 0 add count and cell inside boundary, grid does not shrink or grow
assert.deepEqual(
  calculateEdgeGrowth({
    layout: { x: 7, y: 19, w: 4, h: 4 }, // right = 11 < 12, bottom = 23 < 24
    columns: 12,
    rows: 24,
    growth: { ...EXPAND_DEFAULTS, addColumns: 0, addRows: 0 },
  }),
  { columns: 12, rows: 24, didGrow: false }
);

// 20. calculateEdgeGrowth: cell extending past boundary with 0 add count expands just to fit
assert.deepEqual(
  calculateEdgeGrowth({
    layout: { x: 10, y: 20, w: 5, h: 10 }, // right = 15, bottom = 30
    columns: 12,
    rows: 24,
    growth: { ...EXPAND_DEFAULTS, addColumns: 0, addRows: 0 },
  }),
  { columns: 15, rows: 30, didGrow: true }
);

// 21. calculateEdgeGrowth: clamps expansion at maxColumns / maxRows (default 500)
assert.deepEqual(
  calculateEdgeGrowth({
    layout: { x: 492, y: 495, w: 4, h: 4 }, // right = 496, bottom = 499
    columns: 496,
    rows: 498,
    growth: EXPAND_DEFAULTS,
  }),
  { columns: 500, rows: 500, didGrow: true }
);

// 22. resolveEdgeGrowth: maxColumns/maxRows are always >= minColumns/minRows
assert.deepEqual(resolveEdgeGrowth({ minColumns: 20, maxColumns: 10, minRows: 30, maxRows: 5 }), {
  ...EXPAND_DEFAULTS,
  minColumns: 20,
  maxColumns: 20,
  minRows: 30,
  maxRows: 30,
});

console.log("gridEdgeUtils tests passed");
process.exit(0);
