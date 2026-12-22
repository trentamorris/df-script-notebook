import React from "react";
import { Tooltip, TooltipProps } from "@mui/material";

export interface NotebookTooltipProps extends Omit<TooltipProps, "children"> {
  children: React.ReactElement;
}

export function NotebookTooltip({
  title,
  placement = "bottom",
  enterDelay = 350,
  arrow = true,
  sx,
  children,
  slotProps,
  ...rest
}: NotebookTooltipProps) {
  if (!title) return children;

  return (
    <Tooltip
      title={title}
      placement={placement}
      enterDelay={enterDelay}
      arrow={arrow}
      slotProps={{
        tooltip: {
          sx: {
            backgroundColor: "var(--nb-text-primary, #ffffff)",
            color: "var(--nb-bg-app, #030303)",
            fontSize: "11px",
            fontWeight: 600,
            fontFamily: "var(--nb-font-sans)",
            padding: "4px 8px",
            borderRadius: "6px",
            boxShadow: "var(--nb-shadow-floating, 0 4px 12px -2px rgba(0,0,0,0.65))",
            ...(sx as object),
          },
        },
        arrow: {
          sx: { color: "var(--nb-text-primary, #ffffff)" },
        },
        popper: {
          modifiers: [{ name: "offset", options: { offset: [0, -4] } }],
        },
        ...slotProps,
      }}
      {...rest}
    >
      {children}
    </Tooltip>
  );
}
