import React from "react";

export type CellWidth = "full" | "half";
export type CellType = "code" | "markdown";
export type LayoutMode = "document" | "canvas";

export interface CellLayout {
  x: number; // 0-indexed column
  y: number; // 0-indexed row
  w: number; // column span (e.g. 1 to cols)
  h: number; // row span (e.g. 1 to rows)
  z?: number; // z-index layer
}

export interface CellState {
  id: string;
  type: CellType;
  code: string;
  output: any;
  error: string | null;
  timeTaken: string | null;
  lastRunTime?: string | null;
  execIndex: number | null;
  width?: CellWidth;
  layout?: CellLayout;
  logs?: string[];
  metadata?: Record<string, any>;
  outputNode?: any;
  isCodeCollapsed?: boolean;
  isOutputCollapsed?: boolean;
  splitOrientation?: "vertical" | "horizontal";
  variables?: Record<string, any>;
}

/** `expand`: the grid grows when a cell is dragged to its edge. `fixed`: it never grows. */
export type GridEdgeMode = "expand" | "fixed";

export type GridSizeUnit = "%" | "px" | "rem" | "vw" | "vh" | "dvh" | "svh";

export interface PageGridConfig {
  columns: number;
  rows: number;
  rowHeight: number; // in pixels, default 48px
  showGridLines: boolean;
  colWidthPct?: number;
  colWidthUnit?: GridSizeUnit; // default "%"
  rowHeightPct?: number;
  rowHeightUnit?: GridSizeUnit; // default "%"
  maxWidthPct?: number;
  maxHeightPct?: number;
  edgeMode?: GridEdgeMode; // default "expand"
  edgeAddColumns?: number; // columns added per edge growth (expand mode), default 12
  edgeAddRows?: number; // rows added per edge growth (expand mode), default 4
  minColumns?: number; // default 1
  minRows?: number; // default 1
  maxColumns?: number; // default 500
  maxRows?: number; // default 500
}

export interface NotebookPage {
  id: string;
  title: string;
  cellIds: string[];
  layoutMode?: LayoutMode;
  gridConfig?: PageGridConfig;
}

export interface MoveCellToCanvasOptions {
  cellId: string;
  targetPageId?: string;
  isCopy?: boolean;
  createNewCanvas?: boolean;
}

export interface CanvasPageManagementProps {
  pages: NotebookPage[];
  activePageId: string;
  editingPageId: string | null;
  showGridConfigModal: boolean;
  onSelectPage: (id: string) => void;
  onAddPage: () => void;
  onDeletePage: (id: string) => void;
  onRenamePage: (id: string, newTitle: string) => void;
  onSetEditingPageId: (id: string | null) => void;
  onToggleGridModal: () => void;
  onUpdateGridConfig: (config: Partial<PageGridConfig>) => void;
  onMoveCellToCanvas?: (options: MoveCellToCanvasOptions) => void;
}

export interface NotebookFile {
  name: string;
  cells: CellState[];
  pages?: NotebookPage[];
  activePageId?: string;
  packages?: Record<string, string>;
}

export type CommandScope = "global" | "cell" | "editor";
export type CommandMode = "Global" | "Command Mode" | "Edit Mode";

export interface NotebookCommand {
  id: string;
  name: string;
  defaultKeybinding: string;
  mode: CommandMode;
}

export interface NotebookTheme {
  canvas?: {
    bg?: string;
    surface?: string;
    toolbar?: string;
    border?: string;
    gridDot?: string;
    gridDotAccent?: string;
    text?: string;
    textMuted?: string;
  };
  cell?: {
    bg?: string;
    bgHover?: string;
    bgActive?: string;
    codeBg?: string;
    border?: string;
    focusBorder?: string;
    accent?: string;
  };
  scrollbar?: {
    track?: string;
    thumb?: string;
    thumbHover?: string;
    width?: string;
  };
  status?: {
    success?: string;
    warning?: string;
    error?: string;
  };
  fonts?: {
    sans?: string;
    mono?: string;
  };
}

/** State Types */
export type StateSetter<T> = React.Dispatch<React.SetStateAction<T>>;
export type StateTuple<T> = [T, StateSetter<T>];
