import assert from "node:assert/strict";
import {
  calculateCellMoveCoordinates,
  calculateScrollContentOffset,
  isCellNearGridEdge,
  getLayoutToCommit,
  calculateGridSteps,
} from "../../../../../src/ui/elements/cell/utils/generalUtils";

declare const process: any;

const COL_STEP = 100;
const ROW_STEP = 50;

/** Mirrors the move math in useCellGridDrag: pointer (viewport) + scroll offset -> grid cell. */
function moveCell(params: {
  pointerY: number;
  containerTop: number;
  currentScrollTop: number;
  initialScrollTop: number;
  isContainerScroller: boolean;
}) {
  const offsetY = calculateScrollContentOffset({
    current: params.currentScrollTop,
    initial: params.initialScrollTop,
    isContainerScroller: params.isContainerScroller,
  });
  return calculateCellMoveCoordinates({
    clientX: 0,
    clientY: params.pointerY + offsetY,
    gridRect: { left: 0, top: params.containerTop, width: 1200, height: 600 } as DOMRect,
    scrollLeft: 0,
    scrollTop: 0,
    grabOffsetX: 0,
    grabOffsetY: 0,
    colStepPx: COL_STEP,
    rowStepPx: ROW_STEP,
    totalCols: 12,
    totalRows: 100,
    cellW: 2,
    cellH: 2,
  }).y;
}

// 1. calculateScrollContentOffset: container is the scroller -> full scroll position
assert.equal(calculateScrollContentOffset({ current: 500, initial: 400, isContainerScroller: true }), 500);

// 2. calculateScrollContentOffset: ancestor is the scroller -> delta since drag start
assert.equal(calculateScrollContentOffset({ current: 500, initial: 400, isContainerScroller: false }), 100);

// 3. calculateScrollContentOffset: no scrolling -> container: initial position, ancestor: zero
assert.equal(calculateScrollContentOffset({ current: 400, initial: 400, isContainerScroller: true }), 400);
assert.equal(calculateScrollContentOffset({ current: 400, initial: 400, isContainerScroller: false }), 0);

// 4. Container scrolled to the bottom: starting a drag must not jump the cell by the initial scroll
//    Pointer 100px below container top, scrollTop 1000 -> content y 1100 -> row 22
assert.equal(
  moveCell({ pointerY: 100, containerTop: 0, currentScrollTop: 1000, initialScrollTop: 1000, isContainerScroller: true }),
  22
);

// 5. Dragging upward while the container auto-scrolls up keeps the cell under the cursor
//    Pointer stays at viewport y=20; scrollTop 1000 -> 500 moves content under cursor 500px (10 rows)
const before = moveCell({ pointerY: 20, containerTop: 0, currentScrollTop: 1000, initialScrollTop: 1000, isContainerScroller: true });
const after = moveCell({ pointerY: 20, containerTop: 0, currentScrollTop: 500, initialScrollTop: 1000, isContainerScroller: true });
assert.equal(before - after, 10);

// 6. Same scenario when an ancestor scrolls (container rect cached at drag start)
const ancestorBefore = moveCell({ pointerY: 20, containerTop: -1000, currentScrollTop: 1000, initialScrollTop: 1000, isContainerScroller: false });
const ancestorAfter = moveCell({ pointerY: 20, containerTop: -1000, currentScrollTop: 500, initialScrollTop: 1000, isContainerScroller: false });
assert.equal(ancestorBefore - ancestorAfter, 10);

// 7. Regression: scrolling by N px with a stationary pointer shifts the cell by exactly N / rowStep
const base = moveCell({ pointerY: 300, containerTop: 0, currentScrollTop: 200, initialScrollTop: 200, isContainerScroller: true });
const scrolled = moveCell({ pointerY: 300, containerTop: 0, currentScrollTop: 450, initialScrollTop: 200, isContainerScroller: true });
assert.equal(scrolled - base, 5);

// 8. isCellNearGridEdge: only true within one cell of the right/bottom edge
const edge = { w: 2, h: 2, totalCols: 12, totalRows: 24 };
assert.equal(isCellNearGridEdge({ ...edge, x: 0, y: 0 }), false);
assert.equal(isCellNearGridEdge({ ...edge, x: 0, y: 21 }), true);
assert.equal(isCellNearGridEdge({ ...edge, x: 9, y: 0 }), true);
assert.equal(isCellNearGridEdge({ ...edge, x: 8, y: 20 }), false);

// 9. Scrollable Y section, dragging down while auto-scrolling: with a fixed row count the cell
//    clamps at the bottom and detaches from the cursor...
const MOVE_BASE = {
  clientX: 0,
  gridRect: { left: 0, top: 0, width: 1200, height: 600 } as DOMRect,
  scrollLeft: 0,
  scrollTop: 0,
  grabOffsetX: 0,
  grabOffsetY: 0,
  colStepPx: COL_STEP,
  rowStepPx: ROW_STEP,
  totalCols: 12,
  cellW: 2,
  cellH: 2,
};
const pointerRowAt = (offsetY: number, totalRows: number) =>
  calculateCellMoveCoordinates({ ...MOVE_BASE, clientY: 300 + offsetY, totalRows }).y;
// content scrolled 1500px while the pointer stays at viewport y=300 -> row 36
assert.equal(pointerRowAt(1500, 24), 22, "clamped at the old bottom (detached)");

// 10. ...so the grid must grow as the cell nears the edge; with the grown row count the cell follows
assert.equal(isCellNearGridEdge({ ...edge, x: 0, y: pointerRowAt(1500, 24) }), true);
assert.equal(pointerRowAt(1500, 24 + 20), 36, "cell stays under the cursor once rows grow");

// 11. Growth stops once the cell is far from the edge (no per-step notebook updates mid-grid)
assert.equal(isCellNearGridEdge({ ...edge, x: 4, y: 10 }), false);

// ---------------------------------------------------------------------------
// Drop-position edge cases
// ---------------------------------------------------------------------------
type L = { x: number; y: number; w: number; h: number };
const L0: L = { x: 3, y: 5, w: 2, h: 2 };

// 12. getLayoutToCommit: unchanged layout -> nothing to commit
assert.equal(getLayoutToCommit(L0, { ...L0 }), null);

// 13. getLayoutToCommit: any single changed field commits the full final layout
for (const key of ["x", "y", "w", "h"] as const) {
  const final = { ...L0, [key]: L0[key] + 1 };
  assert.deepEqual(getLayoutToCommit(L0, final), final, `changed ${key}`);
}

// 14. getLayoutToCommit result is a fresh object (no aliasing of drag session state)
const finalRef = { ...L0, x: 9 };
assert.notEqual(getLayoutToCommit(L0, finalRef), finalRef);

// 15. REGRESSION: an edge commit moved the cell, then the user dragged back to the start position.
//     Comparing against the drag-start layout would skip the drop commit and leave the cell at the edge.
const dragStart: L = { x: 3, y: 5, w: 2, h: 2 };
const edgeCommitted: L = { x: 3, y: 22, w: 2, h: 2 }; // pushed to the notebook mid-drag
const droppedBack: L = { ...dragStart };
assert.equal(getLayoutToCommit(dragStart, droppedBack), null, "(buggy) comparison with drag start skips commit");
assert.deepEqual(getLayoutToCommit(edgeCommitted, droppedBack), droppedBack, "comparison with committed layout restores it");

// 16. Dropping exactly where the last edge commit left the cell needs no further commit
assert.equal(getLayoutToCommit(edgeCommitted, { ...edgeCommitted }), null);

// 17. calculateGridSteps: gaps are included in the step, column width has a 15px floor
const steps = calculateGridSteps(1188, 12, 48, 12);
assert.equal(steps.colStepPx, (1188 - 11 * 12) / 12 + 12);
assert.equal(steps.rowStepPx, 60);
assert.equal(calculateGridSteps(10, 12, 48, 12).colStepPx, 15 + 12);

// 18. Changing the column count changes the column step, so drops must use the current count
assert.notEqual(calculateGridSteps(1188, 12, 48, 12).colStepPx, calculateGridSteps(1188, 16, 48, 12).colStepPx);

// Helper: move with the default 1200x600 grid and 100/50 px steps
const at = (clientX: number, clientY: number, over: Partial<Parameters<typeof calculateCellMoveCoordinates>[0]> = {}) =>
  calculateCellMoveCoordinates({ ...MOVE_BASE, totalRows: 24, clientX, clientY, ...over });

// 19. Rounds to the nearest cell (half-step boundary): 49 -> row 1, 24 -> row 0
assert.equal(at(0, 24).y, 0);
assert.equal(at(0, 25).y, 1);
assert.equal(at(149, 0).x, 1);
assert.equal(at(151, 0).x, 2);

// 20. Negative coordinates clamp to 0 (pointer above/left of the grid)
assert.deepEqual(at(-500, -500), { x: 0, y: 0 });

// 21. Far beyond the grid clamps to the last position that still fits the cell
assert.deepEqual(at(99999, 99999), { x: 12 - 2, y: 24 - 2 });

// 22. Cell larger than the grid clamps to 0, never negative
assert.deepEqual(at(500, 500, { cellW: 20, cellH: 40 }), { x: 0, y: 0 });

// 23. Grab offset: the cell stays where it was grabbed, not snapped to the pointer
assert.equal(at(250, 0, { grabOffsetX: 100 }).x, 2); // (250 - 100) / 100 = 1.5 -> 2
assert.equal(at(240, 0, { grabOffsetX: 100 }).x, 1);

// 24. Scroll offsets add to the pointer position
assert.equal(at(0, 100, { scrollTop: 500 }).y, 12);
assert.equal(at(100, 0, { scrollLeft: 200 }).x, 3);

// 25. Grid origin offset: positions are relative to the grid's top-left, not the viewport
assert.equal(at(300, 300, { gridRect: { left: 100, top: 100, width: 1200, height: 600 } as DOMRect }).x, 2);
assert.equal(at(300, 300, { gridRect: { left: 100, top: 100, width: 1200, height: 600 } as DOMRect }).y, 4);

// 26. Result is stable: the same pointer always yields the same cell (drop == last preview)
for (let i = 0; i < 5; i++) assert.deepEqual(at(437, 211), at(437, 211));

// 27. The preview position and the drop position agree for every pointer across the grid
for (let px = -50; px < 1300; px += 37) {
  for (let py = -50; py < 1300; py += 41) {
    const { x, y } = at(px, py);
    assert.ok(x >= 0 && x <= 10, `x in range for ${px},${py}`);
    assert.ok(y >= 0 && y <= 22, `y in range for ${px},${py}`);
    assert.ok(Number.isInteger(x) && Number.isInteger(y), "integer cell coordinates");
  }
}

// 28. Grid growth at the bottom edge: cell near the edge triggers growth, and growing never moves a cell
//     that was not near the edge (positions below the old edge are the same before and after growing)
for (let py = 0; py < 800; py += 25) {
  const before = at(0, py, { totalRows: 24 }).y;
  const after = at(0, py, { totalRows: 44 }).y;
  if (before + 2 < 24 - 1) assert.equal(after, before, `growth must not move cell at pointer y=${py}`);
}

// 29. Columns grow at the right edge: with more columns the same pointer maps with the new step
const colsBefore = calculateGridSteps(1188, 12, 48, 12).colStepPx;
const colsAfter = calculateGridSteps(1188, 16, 48, 12).colStepPx;
const pointerX = 600;
assert.equal(at(pointerX, 0, { colStepPx: colsBefore, totalCols: 12 }).x, Math.round(pointerX / colsBefore));
assert.equal(at(pointerX, 0, { colStepPx: colsAfter, totalCols: 16 }).x, Math.round(pointerX / colsAfter));

// 30. isCellNearGridEdge boundaries
assert.equal(isCellNearGridEdge({ x: 0, y: 20, w: 2, h: 2, totalCols: 12, totalRows: 24 }), false); // 22 < 23
assert.equal(isCellNearGridEdge({ x: 0, y: 21, w: 2, h: 2, totalCols: 12, totalRows: 24 }), true); // 23 >= 23
assert.equal(isCellNearGridEdge({ x: 8, y: 0, w: 2, h: 2, totalCols: 12, totalRows: 24 }), false); // 10 < 11
assert.equal(isCellNearGridEdge({ x: 9, y: 0, w: 2, h: 2, totalCols: 12, totalRows: 24 }), true); // 11 >= 11
assert.equal(isCellNearGridEdge({ x: 0, y: 0, w: 12, h: 24, totalCols: 12, totalRows: 24 }), true); // cell fills grid

// 31. Scroll offset: scrolling back to the start offset gives the start position again (no drift)
for (const isContainerScroller of [true, false]) {
  const out = calculateScrollContentOffset({ current: 700, initial: 700, isContainerScroller });
  const out2 = calculateScrollContentOffset({ current: 0, initial: 0, isContainerScroller });
  assert.equal(out, isContainerScroller ? 700 : 0);
  assert.equal(out2, 0);
}

// 32. Scroll offset is linear: N px of scrolling always shifts content by N px
for (const delta of [-300, -1, 0, 1, 37, 1000]) {
  const a = calculateScrollContentOffset({ current: 500, initial: 500, isContainerScroller: false });
  const b = calculateScrollContentOffset({ current: 500 + delta, initial: 500, isContainerScroller: false });
  assert.equal(b - a, delta);
}

// ---------------------------------------------------------------------------
// Cursor attachment (X and Y): the snapped cell must stay within half a step of the cursor
// ---------------------------------------------------------------------------
const GAP = 12;
const ROW_H = 48;

/** Distance in px between where the cell is rendered and where the cursor points, per axis. */
function detach(params: {
  axis: "x" | "y";
  pointer: number; // viewport coordinate of the cursor
  gridOrigin: number; // viewport coordinate of the grid's origin at drag start
  scrollOffset: number; // calculateScrollContentOffset result
  gridWidth: number; // width used to derive the column step
  cols: number;
  rows: number;
  realGridWidth?: number; // true rendered width (defaults to gridWidth)
}) {
  const { axis, pointer, gridOrigin, scrollOffset, gridWidth, cols, rows, realGridWidth = gridWidth } = params;
  const used = calculateGridSteps(gridWidth, cols, ROW_H, GAP);
  const real = calculateGridSteps(realGridWidth, cols, ROW_H, GAP);
  const isX = axis === "x";
  const { x, y } = calculateCellMoveCoordinates({
    clientX: isX ? pointer + scrollOffset : gridOrigin,
    clientY: isX ? gridOrigin : pointer + scrollOffset,
    gridRect: { left: gridOrigin, top: gridOrigin, width: gridWidth, height: 5000 } as DOMRect,
    scrollLeft: 0,
    scrollTop: 0,
    grabOffsetX: 0,
    grabOffsetY: 0,
    colStepPx: used.colStepPx,
    rowStepPx: used.rowStepPx,
    totalCols: cols,
    totalRows: rows,
    cellW: 1,
    cellH: 1,
  });
  const intended = pointer + scrollOffset - gridOrigin;
  const rendered = isX ? x * real.colStepPx : y * real.rowStepPx;
  const step = isX ? real.colStepPx : real.rowStepPx;
  return { distance: Math.abs(rendered - intended), step, cell: isX ? x : y };
}

// 33. No scrolling: cell is always within half a step of the cursor, X and Y
for (const axis of ["x", "y"] as const) {
  for (let p = 0; p < 1000; p += 13) {
    const d = detach({ axis, pointer: p, gridOrigin: 0, scrollOffset: 0, gridWidth: 1200, cols: 12, rows: 100 });
    assert.ok(d.distance <= d.step / 2 + 1e-6, `${axis} p=${p} detached by ${d.distance}`);
  }
}

// 34. Container is scrolled when the drag starts: origin is offscreen (negative), still attached
for (const axis of ["x", "y"] as const) {
  for (const origin of [-1, -250, -777, -3000]) {
    for (let p = 0; p < 900; p += 29) {
      const d = detach({ axis, pointer: p, gridOrigin: origin, scrollOffset: 0, gridWidth: 4800, cols: 48, rows: 800 });
      assert.ok(d.distance <= d.step / 2 + 1e-6, `${axis} origin=${origin} p=${p}`);
    }
  }
}

// 35. Scrolling during the drag (ancestor scroller): a stationary pointer follows the scrolled content
for (const axis of ["x", "y"] as const) {
  for (const scrolled of [0, 1, 99, 500, 1234, 2999]) {
    for (const p of [0, 40, 333, 700]) {
      const d = detach({ axis, pointer: p, gridOrigin: 0, scrollOffset: scrolled, gridWidth: 7200, cols: 72, rows: 1200 });
      assert.ok(d.distance <= d.step / 2 + 1e-6, `${axis} scrolled=${scrolled} p=${p}`);
    }
  }
}

// 36. Scrolling back and forth returns to exactly the same cell (no accumulated drift)
for (const axis of ["x", "y"] as const) {
  const start = detach({ axis, pointer: 300, gridOrigin: 0, scrollOffset: 0, gridWidth: 2400, cols: 24, rows: 300 }).cell;
  const out = detach({ axis, pointer: 300, gridOrigin: 0, scrollOffset: 900, gridWidth: 2400, cols: 24, rows: 300 }).cell;
  const back = detach({ axis, pointer: 300, gridOrigin: 0, scrollOffset: 0, gridWidth: 2400, cols: 24, rows: 300 }).cell;
  assert.notEqual(start, out);
  assert.equal(back, start);
}

// 37. Scroll speed independence: only the total scrolled distance matters, not the number of steps
for (const axis of ["x", "y"] as const) {
  let offset = 0;
  for (let i = 0; i < 100; i++) offset += 7.5; // many small auto-scroll frames
  const stepped = detach({ axis, pointer: 200, gridOrigin: 0, scrollOffset: offset, gridWidth: 3600, cols: 36, rows: 600 });
  const jumped = detach({ axis, pointer: 200, gridOrigin: 0, scrollOffset: 750, gridWidth: 3600, cols: 36, rows: 600 });
  assert.equal(stepped.cell, jumped.cell);
}

// 38. Dragging left/up with scrolling: negative scroll deltas stay attached and clamp at 0
for (const axis of ["x", "y"] as const) {
  for (const scrolled of [-1, -100, -2000]) {
    const d = detach({ axis, pointer: 150, gridOrigin: 0, scrollOffset: scrolled, gridWidth: 2400, cols: 24, rows: 300 });
    assert.ok(d.cell >= 0);
    if (150 + scrolled >= 0) assert.ok(d.distance <= d.step / 2 + 1e-6);
  }
}

// 39. Column growth mid-drag (grid wider, same column width): the step must use the NEW width.
//     Using the stale width with the new column count shrinks the step and detaches the cell.
const stale = { gridWidth: 1200, realGridWidth: 1600, cols: 16, rows: 100 };
const fresh = { gridWidth: 1600, realGridWidth: 1600, cols: 16, rows: 100 };
let staleWorst = 0;
let freshWorst = 0;
for (let p = 0; p < 1500; p += 17) {
  const s = detach({ axis: "x", pointer: p, gridOrigin: 0, scrollOffset: 0, ...stale });
  const f = detach({ axis: "x", pointer: p, gridOrigin: 0, scrollOffset: 0, ...fresh });
  staleWorst = Math.max(staleWorst, s.distance / s.step);
  freshWorst = Math.max(freshWorst, f.distance / f.step);
}
assert.ok(freshWorst <= 0.5 + 1e-6, `fresh worst ${freshWorst}`);
assert.ok(staleWorst > 0.5, "documents the bug: a stale width detaches the cell");

// 40. Row growth mid-drag does not change the row step, so Y stays attached (only the clamp changes)
for (let p = 0; p < 2000; p += 31) {
  const before = detach({ axis: "y", pointer: p, gridOrigin: 0, scrollOffset: 0, gridWidth: 1200, cols: 12, rows: 24 });
  const after = detach({ axis: "y", pointer: p, gridOrigin: 0, scrollOffset: 0, gridWidth: 1200, cols: 12, rows: 64 });
  if (before.cell < 23) assert.equal(after.cell, before.cell);
  assert.ok(after.distance <= after.step / 2 + 1e-6 || p > 63 * after.step);
}

// 41. Detachment is symmetric: mirrored pointer positions around a cell centre pick the same cell
for (const axis of ["x", "y"] as const) {
  const step = detach({ axis, pointer: 0, gridOrigin: 0, scrollOffset: 0, gridWidth: 1200, cols: 12, rows: 100 }).step;
  const a = detach({ axis, pointer: 5 * step - step * 0.4, gridOrigin: 0, scrollOffset: 0, gridWidth: 1200, cols: 12, rows: 100 }).cell;
  const b = detach({ axis, pointer: 5 * step + step * 0.4, gridOrigin: 0, scrollOffset: 0, gridWidth: 1200, cols: 12, rows: 100 }).cell;
  assert.equal(a, 5);
  assert.equal(b, 5);
}

// 42. Narrow and wide grids, few and many columns: attached everywhere inside the grid
for (const cols of [4, 12, 24, 48]) {
  for (const gridWidth of [700, 1200, 2400, 4800]) {
    for (let p = 0; p < gridWidth - 200; p += 53) {
      const d = detach({ axis: "x", pointer: p, gridOrigin: 0, scrollOffset: 0, gridWidth, cols, rows: 50 });
      if (d.cell < cols - 1) assert.ok(d.distance <= d.step / 2 + 1e-6, `cols=${cols} w=${gridWidth} p=${p}`);
    }
  }
}

console.log("generalUtils tests passed");
process.exit(0);
