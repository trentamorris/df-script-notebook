import React from "react";
import { GridCanvasProps, GridCanvasContextValue } from "./types";
import { calculateEdgeScrollVelocity } from "../../../utils/dragUtils";
import { GridCanvasContext } from "./context";
import GridCanvasOverlay from "./components/grid-canvas-overlay/GridCanvasOverlay";

const DESKTOP_BREAKPOINT_QUERY = "(min-width: 768px)";

export default function GridCanvas({
  gridConfig,
  isInteracting = false,
  gapPx = 12,
  paddingPx = 12,
  children,
  className = "",
  style,
  pages,
  activePageId,
  editingPageId,
  showGridConfigModal,
  onSelectPage,
  onAddPage,
  onDeletePage,
  onRenamePage,
  onSetEditingPageId,
  onToggleGridModal,
  onUpdateGridConfig,
  onMoveCellToCanvas,
  onDropWidget,
  slotProps,
  slots,
}: GridCanvasProps) {
  const cols = gridConfig.columns;
  const rows = gridConfig.rows;
  const rowHeight = gridConfig.rowHeight;

  const [isDesktop, setIsDesktop] = React.useState(() =>
    typeof window !== "undefined" ? window.matchMedia(DESKTOP_BREAKPOINT_QUERY).matches : true
  );

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia(DESKTOP_BREAKPOINT_QUERY);
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const ctxValue = React.useMemo<GridCanvasContextValue>(
    () => ({
      gridConfig,
      isInteracting,
      isDesktop,
      isOptionsPanelOpen: Boolean(showGridConfigModal),
      onToggleOptionsPanel: onToggleGridModal,
      pages,
      activePageId,
      editingPageId,
      showGridConfigModal,
      onSelectPage,
      onAddPage,
      onDeletePage,
      onRenamePage,
      onSetEditingPageId,
      onToggleGridModal,
      onUpdateGridConfig,
      onMoveCellToCanvas,
    }),
    [
      gridConfig,
      isInteracting,
      isDesktop,
      pages,
      activePageId,
      editingPageId,
      showGridConfigModal,
      onSelectPage,
      onAddPage,
      onDeletePage,
      onRenamePage,
      onSetEditingPageId,
      onToggleGridModal,
      onUpdateGridConfig,
      onMoveCellToCanvas,
    ]
  );

  const [dropPreview, setDropPreview] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const dragClientYRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!dropPreview) {
      dragClientYRef.current = null;
      return;
    }
    let rafId = 0;
    const tick = () => {
      const scrollEl = scrollContainerRef.current;
      const clientY = dragClientYRef.current;
      if (scrollEl && clientY !== null) {
        const sb = scrollEl.getBoundingClientRect();
        const vy = calculateEdgeScrollVelocity(clientY, sb.top, sb.bottom);
        if (vy !== 0) scrollEl.scrollTop += vy;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [Boolean(dropPreview)]);

  return (
    <GridCanvasContext.Provider value={ctxValue}>
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden w-full">
        {/* Scrollable Canvas Grid View */}
        <div
          ref={scrollContainerRef}
          className={`flex-1 overflow-auto min-h-0 min-w-0 flex flex-col transition-colors duration-200 ${
            isInteracting ? "bg-[var(--nb-grid-interactive-bg)]" : "bg-transparent"
          }`}
        >
          <div className="w-full">
            <div
              onDragOver={(e) => {
                if (!e.dataTransfer.types.includes("application/x-df-widget")) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
                dragClientYRef.current = e.clientY;
                const rect = e.currentTarget.getBoundingClientRect();
                const colW = (rect.width - paddingPx * 2 - (cols - 1) * gapPx) / cols;
                const colStep = colW + gapPx;
                const rowStep = rowHeight + gapPx;
                const w = Math.min(6, cols);
                const h = 8;
                const x = Math.max(0, Math.min(cols - w, Math.floor((e.clientX - rect.left - paddingPx) / colStep)));
                const y = Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - rect.top - paddingPx) / rowStep)));
                setDropPreview({ x, y, w, h });
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setDropPreview(null);
                }
              }}
              onDrop={(e) => {
                const widgetType = e.dataTransfer.getData("application/x-df-widget") as "code" | "markdown" | "";
                if (!widgetType || !dropPreview) {
                  setDropPreview(null);
                  return;
                }
                e.preventDefault();
                const layout = { ...dropPreview, z: 1 };
                setDropPreview(null);
                onDropWidget?.(widgetType, layout);
              }}
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${rows}, ${rowHeight}px)`,
                gridAutoRows: `${rowHeight}px`,
                gap: `${gapPx}px`,
                position: "relative",
                width: gridConfig.colWidthPct ? `${cols * gridConfig.colWidthPct}${gridConfig.colWidthUnit ?? "%"}` : undefined,
                minHeight: `${rows * rowHeight + (rows - 1) * gapPx + paddingPx * 2}px`,
                ...style,
              }}
              className={`p-3 min-w-[700px] ${className}`}
            >
              <GridCanvasOverlay
                cols={cols}
                rows={rows}
                rowHeight={rowHeight}
                gapPx={gapPx}
                isInteracting={isInteracting || Boolean(dropPreview)}
              />
              {dropPreview && (
                <div
                  style={{
                    gridColumn: `${dropPreview.x + 1} / span ${dropPreview.w}`,
                    gridRow: `${dropPreview.y + 1} / span ${dropPreview.h}`,
                  }}
                  className="rounded-2xl border-2 border-dashed border-sky-400/80 bg-sky-400/10 pointer-events-none z-20"
                />
              )}
              {children}
            </div>
          </div>
        </div>

        {(slots?.toolbar || slotProps?.toolbar) && (
          <div
            {...slotProps?.toolbar}
            className={`shrink-0 z-30 ${slotProps?.toolbar?.className ?? ""}`}
          >
            {slots?.toolbar}
          </div>
        )}
      </div>
    </GridCanvasContext.Provider>
  );
}
