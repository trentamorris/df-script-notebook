import React from "react";
import { CanvasBodyProps } from "./types";
import { Cell, GridCanvas, GridCanvasToolbar } from "../../../../elements";

export default function CanvasBody({
  activeCells,
  gridConfig,
  activeCellId,
  isInteractingContainer,
  onInteractionChange,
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
  ...cellHandlers
}: CanvasBodyProps) {
  const [isInteracting, setIsInteracting] = React.useState(false);
  const pendingDropLayoutRef = React.useRef<{ x: number; y: number; w: number; h: number; z: number } | null>(null);
  const prevCellIdsRef = React.useRef<Set<string>>(new Set(activeCells.map((c) => c.id)));

  React.useEffect(() => {
    const pending = pendingDropLayoutRef.current;
    if (pending) {
      const added = activeCells.find((c) => !prevCellIdsRef.current.has(c.id));
      if (added) {
        pendingDropLayoutRef.current = null;
        cellHandlers.onUpdateLayout?.(added.id, pending);
      }
    }
    prevCellIdsRef.current = new Set(activeCells.map((c) => c.id));
  }, [activeCells, cellHandlers]);

  const handleInteractionChange = (val: boolean) => {
    setIsInteracting(val);
    onInteractionChange?.(val);
  };

  return (
    <GridCanvas
      gridConfig={gridConfig}
      isInteracting={isInteracting}
      pages={pages}
      activePageId={activePageId}
      editingPageId={editingPageId}
      showGridConfigModal={showGridConfigModal}
      onSelectPage={onSelectPage}
      onAddPage={onAddPage}
      onDeletePage={onDeletePage}
      onRenamePage={onRenamePage}
      onSetEditingPageId={onSetEditingPageId}
      onToggleGridModal={onToggleGridModal}
      onUpdateGridConfig={onUpdateGridConfig}
      onMoveCellToCanvas={onMoveCellToCanvas}
      onDropWidget={(type, layout) => {
        pendingDropLayoutRef.current = layout;
        cellHandlers.onAddCell?.(activeCells.length - 1, type);
      }}
      slots={{
        toolbar: <GridCanvasToolbar />,
      }}
    >
      {activeCells.map((cell, idx) => (
        <Cell
          key={cell.id}
          index={idx}
          cell={cell}
          isActive={activeCellId === cell.id}
          totalCells={activeCells.length}
          isGridCanvasMode={true}
          gridConfig={gridConfig}
          onInteractionChange={handleInteractionChange}
          {...cellHandlers}
        />
      ))}
    </GridCanvas>
  );
}

