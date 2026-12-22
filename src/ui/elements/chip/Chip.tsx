import React from "react";
import { ChipProps } from "./types";
import { NotebookTooltip } from "../tooltip/NotebookTooltip";

const VARIANT_STYLES = {
  default: "bg-[var(--nb-bg-hover)] text-[var(--nb-text-heading)] font-medium",
  active: "bg-[var(--cell-bg-chip-hover)] text-[var(--cell-text-dark)] font-medium",
  muted: "bg-[var(--nb-bg-hover)] text-[var(--nb-text-muted)] font-medium",
  accent: "bg-[var(--cell-accent-blue)]/20 text-[var(--cell-accent-blue)] font-semibold",
  primary:
    "bg-[var(--cell-bg-chip-hover)] text-[var(--cell-text-dark)] font-semibold shadow-[var(--cell-shadow-float)]",
} as const;

const VARIANT_HOVER_STYLES = {
  default: "hover:bg-[var(--cell-badge-hover)] hover:text-[var(--nb-text-primary)]",
  active: "hover:bg-[var(--cell-bg-chip-hover)]/90",
  muted: "hover:bg-[var(--cell-badge-hover)] hover:text-[var(--nb-text-primary)]",
  accent: "hover:bg-[var(--cell-accent-blue)]/30",
  primary: "hover:bg-[var(--cell-bg-chip-hover)]/90",
} as const;

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  (
    {
      variant = "default",
      pressFeedback = true,
      hoverFeedback = true,
      children,
      className = "",
      type = "button",
      title,
      ...rest
    },
    ref
  ) => {
    const feedbackClass = pressFeedback ? "press-fdbk" : "";
    const hoverClass = hoverFeedback ? `cursor-pointer ${VARIANT_HOVER_STYLES[variant]}` : "cursor-default";
    const button = (
      <button
        ref={ref}
        type={type}
        data-hover-feedback={hoverFeedback ? undefined : "false"}
        className={`h-8 px-3 rounded-lg text-[14px] font-sans tracking-tight transition-colors border-0 select-none whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${feedbackClass} ${VARIANT_STYLES[variant]} ${hoverClass} ${className}`}
        {...rest}
      >
        {children}
      </button>
    );
    return title ? <NotebookTooltip title={title}>{button}</NotebookTooltip> : button;
  }
);

Chip.displayName = "Chip";
