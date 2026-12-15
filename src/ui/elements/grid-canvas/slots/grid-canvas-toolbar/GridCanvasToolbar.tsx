import React from "react";
import {
  DashboardCustomize,
  Close,
  Add,
  Tune,
  AutoAwesomeMosaic,
  MoreHoriz,
  Menu as MenuIcon,
  KeyboardArrowDown,
} from "@mui/icons-material";
import { ScrollableCanvas, ScrollableCanvasHandle } from "../../../..";
import { Chip, PanelNavigation } from "../../../..";
import { useGridCanvas } from "../../hooks/useGridCanvas";
import {
  GridCanvasToolbarProps,
  GridCanvasDimensionsFlyoutProps,
  GridCanvasDimensionsButtonProps,
  GridCanvasPageSectionProps,
} from "./types";

const GRID_PRESETS = [
  { label: "10x10", cols: 10, rows: 10 },
  { label: "12x24", cols: 12, rows: 24 },
  { label: "20x20", cols: 20, rows: 20 },
  { label: "40x40", cols: 40, rows: 40 },
];

/**
 * Collapsible configuration panel above the toolbar for modifying
 * columns, rows, row height, and quick presets.
 */
export const GridCanvasDimensionsFlyout = React.forwardRef<
  HTMLDivElement,
  GridCanvasDimensionsFlyoutProps
>(() => null);
GridCanvasDimensionsFlyout.displayName = "GridCanvasDimensionsFlyout";

function DimensionStepperRow({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max?: number;
  step?: number;
  suffix?: string;
  onChange: (next: number) => void;
}) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(String(value));

  const clamp = (n: number) =>
    max !== undefined ? Math.max(min, Math.min(max, n)) : Math.max(min, n);

  const commit = () => {
    const parsed = parseInt(draft, 10);
    if (!Number.isNaN(parsed)) {
      onChange(clamp(parsed));
    }
    setIsEditing(false);
  };

  return (
    <div className="flex items-center justify-between gap-4 w-full px-3 h-12 text-[13.5px] select-none">
      <span className="text-[var(--nb-text-primary)] whitespace-nowrap">{label}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        {isEditing ? (
          <input
            type="text"
            inputMode="numeric"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setIsEditing(false);
            }}
            autoFocus
            style={{ width: `${Math.max(1, draft.length)}ch` }}
            className="box-content bg-[var(--nb-bg-hover)] border border-[var(--nb-border-strong)] rounded-lg px-1.5 py-0.5 text-[var(--nb-text-primary)] text-[13.5px] text-right focus:outline-none focus:ring-0"
          />
        ) : (
          <span
            onDoubleClick={(e) => {
              e.stopPropagation();
              setDraft(String(value));
              setIsEditing(true);
            }}
            className="text-right text-[var(--nb-text-primary)] cursor-text px-1.5 py-0.5 border border-transparent rounded-lg hover:bg-white/[0.06]"
          >
            {`${value}${suffix}`}
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange(Math.max(min, value - step));
          }}
          disabled={value <= min}
          className="w-7 h-7 rounded flex items-center justify-center bg-transparent hover:bg-white/[0.12] disabled:opacity-30 text-[var(--nb-text-primary)] text-base font-medium transition-colors cursor-pointer"
        >
          -
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange(clamp(value + step));
          }}
          disabled={max !== undefined && value >= max}
          className="w-7 h-7 rounded flex items-center justify-center bg-transparent hover:bg-white/[0.12] disabled:opacity-30 text-[var(--nb-text-primary)] text-base font-medium transition-colors cursor-pointer"
        >
          +
        </button>
      </div>
    </div>
  );
}

/**
 * Button indicating grid dimensions (e.g. 12 × 24) and toggling the dimensions flyout.
 */
export const GridCanvasDimensionsButton = React.forwardRef<
  HTMLButtonElement,
  GridCanvasDimensionsButtonProps
>(({ gridConfig: propGridConfig, active: propActive, onToggle, render, className = "", ...props }, ref) => {
  const ctx = useGridCanvas();
  const gridConfig = propGridConfig ?? ctx.gridConfig;
  const onUpdateGridConfig = ctx.onUpdateGridConfig;
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const colViewPct = gridConfig.colWidthPct ?? Math.max(1, Math.round(100 / gridConfig.columns));
  const rowViewPct = gridConfig.rowHeightPct ?? Math.max(1, Math.round(100 / gridConfig.rows));
  const isOpen = Boolean(anchorEl);
  const isActive = propActive !== undefined ? propActive : isOpen;

  return (
    <>
      <Chip
        ref={ref}
        variant="default"
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
          setAnchorEl(isOpen ? null : e.currentTarget);
          onToggle?.();
        }}
        className={`!h-10 !px-3 !rounded-none !border-0 !text-xs font-mono ${isActive
            ? "!bg-white/[0.12] !text-white"
            : "!bg-transparent hover:!bg-white/[0.08]"
          } ${className}`}
        {...props}
      >
        {render ? (
          render(gridConfig.columns, gridConfig.rows)
        ) : (
          <>
            <Tune sx={{ fontSize: 13 }} />
            <span>
              {gridConfig.columns} &times; {gridConfig.rows}
            </span>
          </>
        )}
      </Chip>

      <PanelNavigation
        isOpen={isOpen}
        onClose={() => setAnchorEl(null)}
        anchorEl={anchorEl}
        placement="top-end"
        title="Grid Dimensions"
        items={[
          {
            id: "columns",
            label: "Columns",
            disableHighlight: true,
            render: () => (
              <DimensionStepperRow
                label="Columns"
                value={gridConfig.columns}
                min={1}
                onChange={(columns) => onUpdateGridConfig?.({ columns })}
              />
            ),
          },
          {
            id: "rows",
            label: "Rows",
            disableHighlight: true,
            render: () => (
              <DimensionStepperRow
                label="Rows"
                value={gridConfig.rows}
                min={1}
                onChange={(rows) => onUpdateGridConfig?.({ rows })}
              />
            ),
          },
          {
            id: "col-view-pct",
            label: "Column % Viewable",
            disableHighlight: true,
            render: () => (
              <DimensionStepperRow
                label="Column % viewable width"
                value={colViewPct}
                min={1}
                step={1}
                suffix="%"
                onChange={(pct) =>
                  onUpdateGridConfig?.({
                    colWidthPct: pct,
                  })
                }
              />
            ),
          },
          {
            id: "row-view-pct",
            label: "Row % Viewable",
            disableHighlight: true,
            render: () => (
              <DimensionStepperRow
                label="Row % viewable height"
                value={rowViewPct}
                min={1}
                step={1}
                suffix="%"
                onChange={(pct) =>
                  onUpdateGridConfig?.({
                    rowHeightPct: pct,
                  })
                }
              />
            ),
          },
        ]}
      />
    </>
  );
});
GridCanvasDimensionsButton.displayName = "GridCanvasDimensionsButton";

/**
 * Single unified page section containing the scrollable sheet tabs,
 * the page switcher dropdown ('...'), and the add page button ('+').
 */
export const GridCanvasPageSection = React.forwardRef<
  HTMLDivElement,
  GridCanvasPageSectionProps
>(({
  pages: propPages,
  activePageId: propActivePageId,
  editingPageId: propEditingPageId,
  onSelectPage: propOnSelectPage,
  onRenamePage: propOnRenamePage,
  onDeletePage: propOnDeletePage,
  onSetEditingPageId: propOnSetEditingPageId,
  onAddPage: propOnAddPage,
  showAddButton = true,
  showNavigator = true,
  className = "",
  ...props
}, ref) => {
  const ctx = useGridCanvas();
  const pages = propPages ?? ctx.pages ?? [];
  const activePageId = propActivePageId ?? ctx.activePageId ?? "";
  const editingPageId = propEditingPageId !== undefined ? propEditingPageId : ctx.editingPageId;
  const onSelectPage = propOnSelectPage ?? ctx.onSelectPage;
  const onRenamePage = propOnRenamePage ?? ctx.onRenamePage;
  const onDeletePage = propOnDeletePage ?? ctx.onDeletePage;
  const onSetEditingPageId = propOnSetEditingPageId ?? ctx.onSetEditingPageId;
  const onAddPage = propOnAddPage ?? ctx.onAddPage;

  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [tabMenuState, setTabMenuState] = React.useState<{ pageId: string; anchorEl: HTMLElement } | null>(null);
  const moreButtonRef = React.useRef<HTMLButtonElement>(null);
  const scrollableRef = React.useRef<ScrollableCanvasHandle>(null);
  const tabRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map());

  React.useEffect(() => {
    const activeEl = tabRefs.current.get(activePageId);
    if (activeEl && scrollableRef.current) {
      requestAnimationFrame(() => {
        scrollableRef.current?.scrollToElement(activeEl, "smooth");
      });
    }
  }, [activePageId]);

  return (
    <div
      ref={ref}
      className={`min-w-0 flex-1 flex items-center gap-1.5 ${className}`}
      {...props}
    >
      {/* Scrollable Tabs */}
      {/* Navigator & Add Actions (Left, Google Sheets style) */}
      {(showAddButton || showNavigator) && (
        <div className="flex items-center gap-1 shrink-0">
          {showAddButton && (
            <Chip
              onClick={onAddPage}
              className="!h-7 !px-1.5 !bg-transparent hover:!bg-white/[0.08]"
            >
              <Add sx={{ fontSize: 16 }} />
            </Chip>
          )}

          {showNavigator && (
            <>
              <Chip
                ref={moreButtonRef}
                variant={isMenuOpen ? "active" : "default"}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="!h-7 !px-1.5 !bg-transparent hover:!bg-white/[0.08]"
              >
                <MenuIcon sx={{ fontSize: 16 }} />
              </Chip>

              <PanelNavigation
                isOpen={isMenuOpen}
                onClose={() => setIsMenuOpen(false)}
                anchorEl={moreButtonRef.current}
                placement="top-start"
                title="Canvas Pages"
                items={pages.map((p, idx) => ({
                  id: p.id,
                  icon: (
                    <DashboardCustomize
                      sx={{
                        fontSize: 16,
                        color: p.id === activePageId ? "var(--panel-nav-accent)" : "inherit",
                      }}
                    />
                  ),
                  label: p.title || `Canvas ${idx + 1}`,
                  value: p.id === activePageId ? "Active" : undefined,
                  onClick: () => {
                    onSelectPage?.(p.id);
                    setIsMenuOpen(false);
                  },
                }))}
              />
            </>
          )}
        </div>
      )}

      <ScrollableCanvas
        ref={scrollableRef}
        gap={0}
        className="min-w-0 flex-1 [&>div]:!gap-0"
        arrowBackgroundColor="var(--nb-bg-app)"
        arrowColor="var(--nb-text-heading)"
      >
        {pages.map((p) => {
          const isSelected = p.id === activePageId;
          const isEditing = editingPageId === p.id;

          return (
            <Chip
              key={p.id}
              ref={(el: HTMLButtonElement | null) => {
                if (el) {
                  tabRefs.current.set(p.id, el);
                } else {
                  tabRefs.current.delete(p.id);
                }
              }}
              variant={isSelected ? "active" : "default"}
              onClick={() => {
                onSelectPage?.(p.id);
                const el = tabRefs.current.get(p.id);
                if (el && scrollableRef.current) {
                  scrollableRef.current.scrollToElement(el, "smooth");
                }
              }}
              className={`group relative !h-10 !px-3 !rounded-none !border-0 !text-xs font-sans flex items-center gap-1 ${isSelected
                  ? "!bg-white/[0.12] !text-white font-semibold"
                  : "!bg-transparent hover:!bg-white/[0.06] !text-[var(--nb-text-secondary)]"
                }`}
            >
              {isEditing ? (
                <input
                  type="text"
                  defaultValue={p.title}
                  onBlur={(e) => onRenamePage?.(p.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onRenamePage?.(p.id, (e.target as HTMLInputElement).value);
                  }}
                  autoFocus
                  onClick={(e) => e.stopPropagation()}
                  className="bg-black/60 border border-[var(--nb-border-strong)] rounded px-1.5 py-0.5 text-xs text-[var(--nb-text-primary)] outline-none w-24 shrink-0 font-medium"
                />
              ) : (
                <span
                  onDoubleClick={() => onSetEditingPageId?.(p.id)}
                  className="whitespace-nowrap select-none"
                >
                  {p.title}
                </span>
              )}

              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  const tabEl = (e.currentTarget.closest("button") as HTMLElement) ?? e.currentTarget;
                  setTabMenuState(
                    tabMenuState?.pageId === p.id
                      ? null
                      : { pageId: p.id, anchorEl: tabEl }
                  );
                }}
                className="p-0.5 rounded opacity-60 hover:opacity-100 transition-opacity shrink-0 flex items-center ml-0.5"
              >
                <KeyboardArrowDown sx={{ fontSize: 16, stroke: "currentColor", strokeWidth: 0.4 }} />
              </span>
            </Chip>
          );
        })}
      </ScrollableCanvas>

      <PanelNavigation
        isOpen={Boolean(tabMenuState)}
        onClose={() => setTabMenuState(null)}
        anchorEl={tabMenuState?.anchorEl ?? null}
        placement="top-start"
        minWidth={0}
        itemsContainerClassName="p-1.5 flex flex-col gap-0.5"
        items={
          tabMenuState
            ? [
              {
                id: "rename",
                label: "Rename",
                onClick: () => {
                  const id = tabMenuState.pageId;
                  setTabMenuState(null);
                  onSetEditingPageId?.(id);
                },
              },
              ...(pages.length > 1
                ? [
                  {
                    id: "delete",
                    label: "Delete",
                    onClick: () => {
                      const id = tabMenuState.pageId;
                      setTabMenuState(null);
                      onDeletePage?.(id);
                    },
                  },
                ]
                : []),
            ]
            : []
        }
      />
    </div>
  );
});
GridCanvasPageSection.displayName = "GridCanvasPageSection";

/**
 * Composable GridCanvasToolbar container.
 * When rendered with children, it hosts whatever composition of modules the user desires.
 * When rendered without children, it renders the default complete toolbar layout.
 */
export const GridCanvasToolbar = React.forwardRef<
  HTMLDivElement,
  GridCanvasToolbarProps
>(({ children, className = "", ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={`w-full flex flex-col shrink-0 ${className}`}
      {...props}
    >
      {children ? (
        children
      ) : (
        <>
          <GridCanvasDimensionsFlyout />
          <div className="bg-[var(--nb-bg-app)] border-t border-[var(--nb-border-cell)] pl-3 md:pl-5 pr-0 py-0 h-10 flex items-center justify-between select-none shrink-0 z-30 animate-fade-in">
            <div className="w-full flex items-center justify-between gap-3">
              <GridCanvasPageSection />
              <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                <GridCanvasDimensionsButton />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
});
GridCanvasToolbar.displayName = "GridCanvasToolbar";

export default GridCanvasToolbar;
