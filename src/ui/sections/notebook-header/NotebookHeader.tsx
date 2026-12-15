import React from "react";
import {
  WidgetsRounded,
  PlayArrowRounded,
  ReplayRounded,
  BookmarkRounded,
  FileUploadRounded,
  Description,
  AutoAwesomeMosaicRounded,
  ViewStreamRounded,
  KeyboardCommandKeyRounded,
  UndoRounded,
  RedoRounded,
  Code,
  DragIndicator,
  KeyboardArrowDown,
  ChevronRightRounded,
} from "@mui/icons-material";
import { ResponsiveCluster, ResponsiveToolbarItem, Chip, PanelNavigation } from "../../elements";
import { CELL_TYPES } from "../../../constants";
import { CellType } from "../../../types";
import { NotebookHeaderProps } from "./types";
import NotebookHeaderCommandsPanel from "./components/notebook-header-commands-panel/NotebookHeaderCommandsPanel";
import NotebookHeaderPackagesPanel from "./components/notebook-header-packages-panel/NotebookHeaderPackagesPanel";
import { ViewInArRounded } from "@mui/icons-material";

const HEADER_ICON_SX = { fontSize: 20 };
const THICK_STROKE_ICON_SX = { fontSize: 20, stroke: "currentColor", strokeWidth: 0.8 };

export default function NotebookHeader({
  notebookName,
  isEditingName,
  layoutMode,
  isSaved,
  onSetNotebookName,
  onSetIsEditingName,
  onAddCell,
  onRunAll,
  onClearOutputs,
  onResetNotebook,
  onSaveNotebook,
  onTriggerLoadNotebook,
  onToggleLayoutMode,
  onFileChange,
  fileInputRef,
  bindings,
  onUpdateBinding,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  isCommandsOpen: controlledIsCommandsOpen,
  onToggleCommands,
  packages,
  onAddPackage,
  onRemovePackage,
}: NotebookHeaderProps & {
  packages?: Record<string, string>;
  isSaved?: boolean;
  onAddPackage?: (name: string, version: string) => void;
  onRemovePackage?: (name: string) => void;
}) {
  const isCanvas = layoutMode === "canvas";
  const [localSaved, setLocalSaved] = React.useState(false);
  const effectiveIsSaved = isSaved ?? localSaved;
  const handleSave = () => {
    setLocalSaved(true);
    onSaveNotebook();
  };
  const [internalCommandsAnchorEl, setInternalCommandsAnchorEl] = React.useState<HTMLElement | null>(null);
  const [packagesAnchorEl, setPackagesAnchorEl] = React.useState<HTMLElement | null>(null);
  const [widgetAnchorEl, setWidgetAnchorEl] = React.useState<HTMLElement | null>(null);
  const [settingsAnchorEl, setSettingsAnchorEl] = React.useState<HTMLElement | null>(null);
  const settingsBtnRef = React.useRef<HTMLButtonElement>(null);
  const isCommandsOpen = controlledIsCommandsOpen !== undefined ? controlledIsCommandsOpen : Boolean(internalCommandsAnchorEl);
  const commandsAnchorEl = internalCommandsAnchorEl || (isCommandsOpen ? document.getElementById("notebook-commands-btn") : null);


  return (
    <div className="sticky top-0 bg-[var(--nb-bg-app)] z-30 w-full flex items-center justify-between py-2 px-4 md:px-6 select-none shrink-0">
      <div className="w-full flex items-center justify-between gap-4">
        {/* Notebook Title Pill */}
        <div className="flex items-center shrink-0">
          {isEditingName ? (
            <input
              type="text"
              value={notebookName}
              onChange={(e) => onSetNotebookName(e.target.value)}
              onBlur={() => onSetIsEditingName(false)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSetIsEditingName(false);
              }}
              autoFocus
              className="bg-[var(--nb-bg-hover)] border border-[var(--nb-border-strong)] rounded-lg px-2.5 py-1 text-[var(--nb-text-primary)] text-sm tracking-wide focus:outline-none focus:border-[var(--nb-border-focus)]"
            />
          ) : (
            <div
              onDoubleClick={() => onSetIsEditingName(true)}
              title="Double-click to rename notebook"
              className="text-[18px] font-bold tracking-wide text-[var(--nb-text-secondary)] hover:text-[var(--nb-text-primary)] cursor-pointer transition-colors flex items-center px-2 py-1 rounded-lg hover:bg-[var(--nb-bg-raised)]"
            >
              <span>{notebookName}</span>
            </div>
          )}
        </div>

        {/* Carousel + View Mode Toggle */}
        <div className="min-w-0 flex-1 flex items-center justify-end gap-2">
          <ResponsiveCluster
            className="w-full min-w-0"
            overflowIcon={undefined}
            items={[
              {
                id: "widget",
                align: "end",
                priority: 100,
                label: "Widget",
                icon: <WidgetsRounded sx={HEADER_ICON_SX} />,
                element: (
                  <Chip onClick={(e) => setWidgetAnchorEl(widgetAnchorEl ? null : e.currentTarget)}>
                    <WidgetsRounded sx={HEADER_ICON_SX} />
                    <span>Widget</span>
                  </Chip>
                ),
              },
              {
                id: "run-all",
                align: "end",
                priority: 90,
                label: "Run All",
                icon: <PlayArrowRounded sx={{ fontSize: 22 }} />,
                onClick: onRunAll,
                element: (
                  <Chip onClick={onRunAll}>
                    <PlayArrowRounded sx={{ fontSize: 22 }} />
                    <span>Run All</span>
                  </Chip>
                ),
              },
              {
                id: "reset",
                align: "end",
                priority: 50,
                label: "Reset",
                icon: <ReplayRounded sx={THICK_STROKE_ICON_SX} />,
                onClick: onResetNotebook,
                element: (
                  <Chip onClick={onResetNotebook}>
                    <ReplayRounded sx={THICK_STROKE_ICON_SX} />
                    <span>Reset</span>
                  </Chip>
                ),
              },
              ...(onUndo
                ? [
                  {
                    id: "undo",
                    align: "end" as const,
                    priority: 40,
                    label: "Undo",
                    icon: <UndoRounded sx={THICK_STROKE_ICON_SX} />,
                    onClick: onUndo,
                    disabled: canUndo === false,
                    element: (
                      <Chip
                        onClick={onUndo}
                        className={canUndo === false ? "opacity-40 pointer-events-none" : ""}
                      >
                        <UndoRounded sx={THICK_STROKE_ICON_SX} />
                        <span>Undo</span>
                      </Chip>
                    ),
                  },
                ]
                : []),
              ...(onRedo
                ? [
                  {
                    id: "redo",
                    align: "end" as const,
                    priority: 35,
                    label: "Redo",
                    icon: <RedoRounded sx={THICK_STROKE_ICON_SX} />,
                    onClick: onRedo,
                    disabled: canRedo === false,
                    element: (
                      <Chip
                        onClick={onRedo}
                        className={canRedo === false ? "opacity-40 pointer-events-none" : ""}
                      >
                        <RedoRounded sx={THICK_STROKE_ICON_SX} />
                        <span>Redo</span>
                      </Chip>
                    ),
                  },
                ]
                : []),
              {
                id: "save",
                align: "end",
                priority: 30,
                label: "Save",
                icon: <BookmarkRounded sx={HEADER_ICON_SX} />,
                onClick: onSaveNotebook,
                element: (
                  <Chip onClick={onSaveNotebook}>
                    <BookmarkRounded sx={HEADER_ICON_SX} />
                    <span>Save</span>
                  </Chip>
                ),
              },
              {
                id: "load",
                align: "end",
                priority: 25,
                label: "Load",
                icon: <FileUploadRounded sx={HEADER_ICON_SX} />,
                onClick: onTriggerLoadNotebook,
                element: (
                  <Chip onClick={onTriggerLoadNotebook}>
                    <FileUploadRounded sx={HEADER_ICON_SX} />
                    <span>Load</span>
                  </Chip>
                ),
              },
              {
                id: "layout-mode",
                align: "end",
                priority: 20,
                label: isCanvas ? "Canvas" : "Document",
                icon: isCanvas ? (
                  <AutoAwesomeMosaicRounded sx={HEADER_ICON_SX} />
                ) : (
                  <ViewStreamRounded sx={HEADER_ICON_SX} />
                ),
                onClick: onToggleLayoutMode,
                element: (
                  <Chip
                    onClick={onToggleLayoutMode}
                    variant="default"
                  >
                    {isCanvas ? (
                      <AutoAwesomeMosaicRounded sx={HEADER_ICON_SX} />
                    ) : (
                      <ViewStreamRounded sx={HEADER_ICON_SX} />
                    )}
                    <span>{isCanvas ? "Canvas" : "Document"}</span>
                  </Chip>
                ),
              },
              {
                id: "packages",
                align: "end",
                priority: 15,
                label: "Packages",
                icon: <ViewInArRounded sx={HEADER_ICON_SX} />,
                onClick: () => {
                  const anchor = document.getElementById("notebook-packages-btn") ?? document.body;
                  setPackagesAnchorEl(packagesAnchorEl ? null : anchor);
                },
                element: (
                  <Chip
                    id="notebook-packages-btn"
                    onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                      setPackagesAnchorEl(packagesAnchorEl ? null : e.currentTarget);
                    }}
                    variant={packagesAnchorEl ? "active" : "default"}
                    title="Manage notebook npm packages"
                  >
                    <ViewInArRounded sx={HEADER_ICON_SX} />
                    <span>Packages</span>
                  </Chip>
                ),
              },
              {
                id: "commands",
                align: "end",
                priority: 10,
                label: "Commands",
                icon: <KeyboardCommandKeyRounded sx={THICK_STROKE_ICON_SX} />,
                onClick: () => {
                  const anchor = document.getElementById("notebook-commands-btn") ?? document.body;
                  if (onToggleCommands) {
                    onToggleCommands(isCommandsOpen ? null : anchor);
                  } else {
                    setInternalCommandsAnchorEl(internalCommandsAnchorEl ? null : anchor);
                  }
                },
                element: (
                  <Chip
                    id="notebook-commands-btn"
                    onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                      if (onToggleCommands) {
                        onToggleCommands(isCommandsOpen ? null : e.currentTarget);
                      } else {
                        setInternalCommandsAnchorEl(internalCommandsAnchorEl ? null : e.currentTarget);
                      }
                    }}
                    variant={isCommandsOpen ? "active" : "default"}
                    title="View all notebook commands & keybindings"
                  >
                    <KeyboardCommandKeyRounded sx={THICK_STROKE_ICON_SX} />
                    <span>Commands</span>
                  </Chip>
                ),
              },
            ]}
          />

          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileChange}
            accept=".dfnb"
            className="hidden"
          />

          <PanelNavigation
            isOpen={Boolean(widgetAnchorEl)}
            onClose={() => setWidgetAnchorEl(null)}
            anchorEl={widgetAnchorEl}
            placement="bottom-start"
            className="mt-2"
            title="Add Widget"
            items={CELL_TYPES.map(({ type, label }: { type: CellType; label: string }) => ({
              id: type,
              label,
              render: () => (
                <div
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("application/x-df-widget", type);
                    e.dataTransfer.setData("text/plain", type);
                    e.dataTransfer.effectAllowed = "copy";
                    const ghost = document.createElement("div");
                    ghost.style.width = "1px";
                    ghost.style.height = "1px";
                    ghost.style.opacity = "0";
                    document.body.appendChild(ghost);
                    e.dataTransfer.setDragImage(ghost, 0, 0);
                    setTimeout(() => {
                      ghost.remove();
                      setWidgetAnchorEl(null);
                    }, 0);
                  }}
                  onClick={() => {
                    onAddCell(type);
                    setWidgetAnchorEl(null);
                  }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium text-[var(--nb-text-secondary)] hover:text-[var(--nb-text-primary)] cursor-grab active:cursor-grabbing select-none"
                  title={`Click to add or drag ${label} onto grid`}
                >
                  <DragIndicator sx={{ fontSize: 15 }} className="text-[var(--nb-text-muted)] shrink-0" />
                  <span>{label}</span>
                  {type === "code" ? (
                    <Code sx={{ fontSize: 16 }} className="text-[var(--nb-text-secondary)] ml-auto shrink-0" />
                  ) : (
                    <Description sx={{ fontSize: 16 }} className="text-[var(--nb-text-secondary)] ml-auto shrink-0" />
                  )}
                </div>
              ),
            }))}
          />

          <PanelNavigation
            isOpen={Boolean(settingsAnchorEl)}
            onClose={() => setSettingsAnchorEl(null)}
            anchorEl={settingsAnchorEl}
            title="Settings"
            items={[
              {
                id: "packages",
                label: "Packages",
                icon: <ViewInArRounded sx={HEADER_ICON_SX} />,
                rightElement: <ChevronRightRounded sx={{ fontSize: 16, opacity: 0.6 }} />,
                onClick: () => {
                  const anchor = settingsBtnRef.current ?? settingsAnchorEl;
                  setSettingsAnchorEl(null);
                  setPackagesAnchorEl(anchor);
                },
              },
              {
                id: "commands",
                label: "Commands",
                icon: <KeyboardCommandKeyRounded sx={{ fontSize: 16 }} />,
                rightElement: <ChevronRightRounded sx={{ fontSize: 16, opacity: 0.6 }} />,
                onClick: () => {
                  const anchor = settingsBtnRef.current ?? settingsAnchorEl;
                  setSettingsAnchorEl(null);
                  if (onToggleCommands) {
                    onToggleCommands(anchor);
                  } else {
                    setInternalCommandsAnchorEl(anchor);
                  }
                },
              },
            ]}
          />

          <NotebookHeaderPackagesPanel
            isOpen={Boolean(packagesAnchorEl)}
            onClose={() => setPackagesAnchorEl(null)}
            anchorEl={packagesAnchorEl}
            packages={packages}
            onAddPackage={onAddPackage}
            onRemovePackage={onRemovePackage}
          />

          <NotebookHeaderCommandsPanel
            isOpen={isCommandsOpen}
            onClose={() => {
              if (onToggleCommands) {
                onToggleCommands(null);
              } else {
                setInternalCommandsAnchorEl(null);
              }
            }}
            anchorEl={commandsAnchorEl}
            bindings={bindings}
            onUpdateBinding={onUpdateBinding}
          />
        </div>
      </div>
    </div>
  );
}

