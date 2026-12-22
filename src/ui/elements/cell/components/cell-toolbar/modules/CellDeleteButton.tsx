import React from "react";
import { CloseRounded } from "@mui/icons-material";
import { Chip } from "../../../../chip/Chip";
import { useCellContext } from "../../../hooks/useCellContext";

export function CellDeleteButton() {
  const { cell, onDelete, keybindings } = useCellContext();
  const deleteShortcut = keybindings?.["notebook.cell.delete"];
  const tooltip = deleteShortcut ? `Delete Cell (${deleteShortcut})` : "Delete Cell";

  return (
    <Chip
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete(cell.id);
      }}
      title={tooltip}
      className="!h-7 !w-7 !p-0 !rounded-md !flex !items-center !justify-center hover:!bg-[var(--cell-accent-red)] hover:!text-[var(--nb-text-primary)]"
    >
      <CloseRounded sx={{ fontSize: 17, stroke: "currentColor", strokeWidth: 0.35 }} />
    </Chip>
  );
}
