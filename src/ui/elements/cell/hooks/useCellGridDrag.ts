import React from "react";
import { CellLayout } from "../../../../types";
import { UseCellGridDragOptions, UseCellGridDragReturn } from "../types";
import {
  DragSession as CoreDragSession,
  startDragSession,
  useDragAutoScroll,
} from "../../../../utils/dragUtils";
import { getScrollableAncestor } from "../../../../utils/layoutUtils";
import { usePointerDrag } from "../../../../hooks/usePointerDrag";
import {
  ResizeDirection,
  calculateGridSteps,
  calculateCellMoveCoordinates,
  calculateScrollContentOffset,
  calculateCellResizeLayout,
  getLayoutToCommit,
} from "../utils/generalUtils";
import { resolveEdgeGrowth, shouldCommitAtEdge } from "../../../../utils/gridEdgeUtils";

interface DragSession {
  initialLayout: CellLayout;
  /** Layout last pushed to the notebook (drag start, or the latest edge commit). */
  committed: { x: number; y: number; w: number; h: number };
  direction?: ResizeDirection;
  coreSession?: CoreDragSession;
  scrollPos?: { left: number; top: number };
  gridRect?: DOMRect;
  lastX: number;
  lastY: number;
  lastW: number;
  lastH: number;
  scrollXEl: HTMLElement | null;
  scrollYEl: HTMLElement | null;
}

const DEFAULT_GAP_PX = 12;

export function useCellGridDrag({
  cellId,
  layout,
  isGridCanvasMode,
  gridConfig,
  cellElementRef,
  onUpdateLayout,
  onInteractionChange,
}: UseCellGridDragOptions): UseCellGridDragReturn {
  const [isMoving, setIsMoving] = React.useState(false);
  const [isResizing, setIsResizing] = React.useState(false);
  const [liveLayout, setLiveLayout] = React.useState<CellLayout | null>(null);

  const baseLayout = layout ?? { x: 0, y: 0, w: 12, h: 6, z: 1 };
  const totalCols = gridConfig?.columns ?? 12;
  const totalRows = gridConfig?.rows ?? 24;
  const rowHeight = gridConfig?.rowHeight ?? 48;
  const gapPx = DEFAULT_GAP_PX;

  const moveSessionRef = React.useRef<DragSession | null>(null);
  const resizeSessionRef = React.useRef<DragSession | null>(null);
  const removeScrollListenerRef = React.useRef<(() => void) | null>(null);
  const pointerRef = React.useRef({ x: 0, y: 0 });
  // The grid grows while dragging near its edge; the move clamp must see the latest row count.
  const totalRowsRef = React.useRef(totalRows);
  totalRowsRef.current = totalRows;
  const totalColsRef = React.useRef(totalCols);
  totalColsRef.current = totalCols;
  const edgeGrowthRef = React.useRef(resolveEdgeGrowth(gridConfig));
  edgeGrowthRef.current = resolveEdgeGrowth(gridConfig);

  const updateMove = React.useCallback((clientX: number, clientY: number) => {
    const session = moveSessionRef.current;
    const container = cellElementRef.current?.parentElement;
    if (!session || !container) return;

    if (session.coreSession) {
      session.coreSession.move(clientX, clientY, performance.now());
    }
  }, [cellElementRef]);

  const updateResize = React.useCallback((clientX: number, clientY: number) => {
    const session = resizeSessionRef.current;
    const container = cellElementRef.current?.parentElement;
    if (!session || !container) return;

    const gridRect = session.gridRect ?? container.getBoundingClientRect();
    const { colStepPx, rowStepPx } = calculateGridSteps(gridRect.width, totalCols, rowHeight, gapPx);

    const { x, y, w, h } = calculateCellResizeLayout({
      clientX,
      clientY,
      gridRect,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
      initialLayout: session.initialLayout,
      direction: session.direction ?? "se",
      colStepPx,
      rowStepPx,
      totalCols,
    });

    if (x === session.lastX && y === session.lastY && w === session.lastW && h === session.lastH) return;
    session.lastX = x;
    session.lastY = y;
    session.lastW = w;
    session.lastH = h;

    setLiveLayout((prev) => ({ ...(prev ?? session.initialLayout), x, y, w, h }));
  }, [cellElementRef, totalCols, rowHeight, gapPx]);

  // Commit once on drop instead of re-rendering the whole notebook per grid step.
  const _commitLayout = (session: DragSession | null) => {
    if (!session) return;
    const { lastX: x, lastY: y, lastW: w, lastH: h } = session;
    const toCommit = getLayoutToCommit(session.committed, { x, y, w, h });
    if (toCommit) onUpdateLayout?.(cellId, toCommit);
  };

  // --- Edge auto-scroll (shared useDragAutoScroll; one instance per axis since scrollers can differ) ---
  const _getActiveSession = () => moveSessionRef.current ?? resizeSessionRef.current;
  const _handleAutoScroll = (scroller: HTMLElement) => {
    const session = _getActiveSession();
    if (!session) return;
    // Sync now: scroll events arrive a frame late, which would leave the cell behind the cursor.
    if (session.scrollPos && scroller === session.scrollXEl) session.scrollPos.left = scroller.scrollLeft;
    if (session.scrollPos && scroller === session.scrollYEl) session.scrollPos.top = scroller.scrollTop;
    const { x, y } = pointerRef.current;
    if (moveSessionRef.current) updateMove(x, y);
    else updateResize(x, y);
  };
  const isDragging = isMoving || isResizing;

  // The grid grows while dragging near its edge. The cached container width / scroll extent then go
  // stale (column step = width / cols), which detaches the cell from the cursor, so re-measure once.
  React.useEffect(() => {
    const session = moveSessionRef.current;
    if (!isMoving || !session?.coreSession) return;
    session.coreSession.remeasure();
    updateMove(pointerRef.current.x, pointerRef.current.y);
  }, [isMoving, totalCols, totalRows, updateMove]);
  const { update: updateScrollX } = useDragAutoScroll({
    isActive: isDragging,
    axes: ["x"],
    getContainer: () => _getActiveSession()?.scrollXEl ?? null,
    getPointer: () => pointerRef.current,
    onScroll: _handleAutoScroll,
  });
  const { update: updateScrollY } = useDragAutoScroll({
    isActive: isDragging,
    axes: ["y"],
    getContainer: () => _getActiveSession()?.scrollYEl ?? null,
    getPointer: () => pointerRef.current,
    onScroll: _handleAutoScroll,
  });

  // --- Move Pointer Drag ---
  const { startDrag: handleMovePointerDown } = usePointerDrag({
    canStart: () => Boolean(isGridCanvasMode && onUpdateLayout),
    onStart: (e) => {
      setIsMoving(true);
      onInteractionChange?.(true);

      const cellEl = cellElementRef.current;
      const container = cellEl?.parentElement;
      const initialLayout = { ...baseLayout };

      // Scrollers are searched from the grid container (not the cell itself): a cell with its own
      // overflow would otherwise be picked, and its bounds move with the drag.
      const scrollXEl = getScrollableAncestor({ el: container ?? null, axis: "x", checkScrollbounds: false });
      const scrollYEl = getScrollableAncestor({ el: container ?? null, axis: "y", checkScrollbounds: false });
      const initialScrollLeft = scrollXEl?.scrollLeft ?? 0;
      const initialScrollTop = scrollYEl?.scrollTop ?? 0;

      // Tracked via scroll events (and updated synchronously by auto-scroll) so pointer moves
      // never read scrollLeft/Top, which forces layout.
      const scrollPos = { left: initialScrollLeft, top: initialScrollTop };
      const onScroll = () => {
        scrollPos.left = scrollXEl?.scrollLeft ?? 0;
        scrollPos.top = scrollYEl?.scrollTop ?? 0;
      };
      scrollXEl?.addEventListener("scroll", onScroll, { passive: true });
      if (scrollYEl !== scrollXEl) scrollYEl?.addEventListener("scroll", onScroll, { passive: true });
      removeScrollListenerRef.current = () => {
        scrollXEl?.removeEventListener("scroll", onScroll);
        scrollYEl?.removeEventListener("scroll", onScroll);
      };

      const coreSession =
        cellEl && container
          ? startDragSession({
              container,
              handleEl: cellEl,
              clientX: e.clientX,
              clientY: e.clientY,
              pointerType: e.pointerType === "touch" ? "touch" : "mouse",
              getProps: () => ({
                orientation: "horizontal",
                anchor: "left",
                onPointerMove: (data) => {
                  const scrollDx = calculateScrollContentOffset({
                    current: scrollPos.left,
                    initial: initialScrollLeft,
                    isContainerScroller: scrollXEl === container,
                  });
                  const scrollDy = calculateScrollContentOffset({
                    current: scrollPos.top,
                    initial: initialScrollTop,
                    isContainerScroller: scrollYEl === container,
                  });
                  const { colStepPx, rowStepPx } = calculateGridSteps(
                    data.containerRect.adjustedWidth,
                    totalColsRef.current,
                    rowHeight,
                    gapPx
                  );
                  const { x, y } = calculateCellMoveCoordinates({
                    clientX: data.containerRect.containerLeftX + data.x.px + scrollDx,
                    clientY: data.containerRect.containerTopY + data.y.px + scrollDy,
                    gridRect: {
                      left: data.containerRect.containerLeftX,
                      top: data.containerRect.containerTopY,
                      width: data.containerRect.adjustedWidth,
                      height: data.containerRect.adjustedHeight,
                    } as DOMRect,
                    scrollLeft: 0,
                    scrollTop: 0,
                    grabOffsetX: 0,
                    grabOffsetY: 0,
                    colStepPx,
                    rowStepPx,
                    totalCols: totalColsRef.current,
                    totalRows: totalRowsRef.current,
                    cellW: initialLayout.w,
                    cellH: initialLayout.h,
                  });
                  const cur = moveSessionRef.current;
                  if (cur && x === cur.lastX && y === cur.lastY) return;
                  if (cur) {
                    cur.lastX = x;
                    cur.lastY = y;
                  }
                  setLiveLayout((prev) => ({ ...(prev ?? initialLayout), x, y }));
                  // Only at the edge (in expand mode): commit so the grid grows and the cell keeps following the cursor.
                  const shouldCommit = shouldCommitAtEdge(
                    { x, y, w: initialLayout.w, h: initialLayout.h },
                    { totalCols: totalColsRef.current, totalRows: totalRowsRef.current },
                    edgeGrowthRef.current
                  );
                  if (shouldCommit && cur) {
                    cur.committed = { ...cur.committed, x, y };
                    onUpdateLayout?.(cellId, { x, y });
                  }
                },
              }),
            })
          : undefined;

      const session: DragSession = {
        initialLayout,
        committed: { x: initialLayout.x, y: initialLayout.y, w: initialLayout.w, h: initialLayout.h },
        coreSession,
        scrollPos,
        lastX: initialLayout.x,
        lastY: initialLayout.y,
        lastW: initialLayout.w,
        lastH: initialLayout.h,
        scrollXEl,
        scrollYEl,
      };
      moveSessionRef.current = session;
      pointerRef.current = { x: e.clientX, y: e.clientY };
    },
    onMove: ({ clientX, clientY }) => {
      pointerRef.current = { x: clientX, y: clientY };
      updateMove(clientX, clientY);
      updateScrollX();
      updateScrollY();
    },
    onEnd: () => {
      removeScrollListenerRef.current?.();
      removeScrollListenerRef.current = null;
      _commitLayout(moveSessionRef.current);
      moveSessionRef.current = null;
      setIsMoving(false);
      setLiveLayout(null);
      onInteractionChange?.(false);
    },
  });

  const resizeDirectionRef = React.useRef<ResizeDirection>("se");

  // --- Resize Pointer Drag ---
  const { startDrag: startResizeDrag } = usePointerDrag({
    cursor: "se-resize",
    canStart: () => Boolean(isGridCanvasMode && onUpdateLayout),
    onStart: (e) => {
      setIsResizing(true);
      onInteractionChange?.(true);

      const cellEl = cellElementRef.current;
      const container = cellEl?.parentElement;
      const initialLayout = { ...baseLayout };
      const scrollXEl = getScrollableAncestor({ el: container ?? null, axis: "x", checkScrollbounds: false });
      const scrollYEl = getScrollableAncestor({ el: container ?? null, axis: "y", checkScrollbounds: false });
      const session: DragSession = {
        initialLayout,
        committed: { x: initialLayout.x, y: initialLayout.y, w: initialLayout.w, h: initialLayout.h },
        direction: resizeDirectionRef.current,
        gridRect: container ? container.getBoundingClientRect() : undefined,
        lastX: initialLayout.x,
        lastY: initialLayout.y,
        lastW: initialLayout.w,
        lastH: initialLayout.h,
        scrollXEl,
        scrollYEl,
      };
      resizeSessionRef.current = session;
      pointerRef.current = { x: e.clientX, y: e.clientY };
    },
    onMove: ({ clientX, clientY }) => {
      pointerRef.current = { x: clientX, y: clientY };
      updateResize(clientX, clientY);
      updateScrollX();
      updateScrollY();
    },
    onEnd: () => {
      _commitLayout(resizeSessionRef.current);
      resizeSessionRef.current = null;
      setIsResizing(false);
      setLiveLayout(null);
      onInteractionChange?.(false);
    },
  });

  const handleResizePointerDown = React.useCallback(
    (e: React.PointerEvent, direction: ResizeDirection = "se") => {
      resizeDirectionRef.current = direction;
      startResizeDrag(e);
    },
    [startResizeDrag]
  );

  return {
    isMoving,
    isResizing,
    liveLayout,
    handleMovePointerDown,
    handleResizePointerDown,
  };
}
