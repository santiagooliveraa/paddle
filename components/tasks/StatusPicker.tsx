"use client";

import { useState, useRef, useEffect } from "react";
import {
  Circle,
  Loader2,
  Ban,
  Eye,
  CheckCircle2,
  XCircle,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import { TASK_STATUSES, type TaskStatus } from "@/lib/task-types";
import { cn } from "@/lib/utils";

export const STATUS_META: Record<
  TaskStatus,
  { label: string; icon: LucideIcon; tone: string; chip: string; dot: string }
> = {
  todo: {
    label: "Por hacer",
    icon: Circle,
    tone: "text-fg-muted",
    chip: "bg-bg-soft border-border-soft text-fg-dim",
    dot: "bg-fg-muted",
  },
  in_progress: {
    label: "En proceso",
    icon: Loader2,
    tone: "text-accent",
    chip: "bg-accent/10 border-accent/30 text-accent",
    dot: "bg-accent",
  },
  blocked: {
    label: "Bloqueado",
    icon: Ban,
    tone: "text-danger",
    chip: "bg-danger/10 border-danger/30 text-danger",
    dot: "bg-danger",
  },
  review: {
    label: "En revisión",
    icon: Eye,
    tone: "text-blue-400",
    chip: "bg-blue-500/10 border-blue-500/30 text-blue-400",
    dot: "bg-blue-400",
  },
  done: {
    label: "Hecho",
    icon: CheckCircle2,
    tone: "text-success",
    chip: "bg-success/10 border-success/30 text-success",
    dot: "bg-success",
  },
  cancelled: {
    label: "Cancelado",
    icon: XCircle,
    tone: "text-fg-muted",
    chip: "bg-bg-soft border-border-soft text-fg-muted line-through",
    dot: "bg-fg-muted",
  },
};

export function StatusPicker({
  value,
  onChange,
  disabled,
  variant = "chip",
}: {
  value: TaskStatus;
  onChange: (s: TaskStatus) => void;
  disabled?: boolean;
  /** "chip" = compact pill (rows). "field" = full-width select (editor). */
  variant?: "chip" | "field";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const meta = STATUS_META[value];
  const Icon = meta.icon;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  const buttonBase =
    variant === "field"
      ? "w-full justify-between rounded-md bg-bg-soft border border-border-soft hover:border-border h-9 px-3"
      : "rounded-full border h-7 px-2.5";

  return (
    <div ref={ref} className={cn("relative inline-block", variant === "field" && "w-full")}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((v) => !v);
        }}
        disabled={disabled}
        className={cn(
          "inline-flex items-center gap-1.5 text-xs font-medium transition-colors",
          buttonBase,
          variant === "chip" && meta.chip,
          variant === "field" && "text-fg",
          disabled && "opacity-50 cursor-not-allowed",
        )}
      >
        <Icon
          className={cn(
            "h-3.5 w-3.5",
            value === "in_progress" && "animate-spin",
            variant === "field" && meta.tone,
          )}
        />
        <span className="truncate">{meta.label}</span>
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>

      {open && (
        <div
          className={cn(
            "absolute z-30 mt-1 rounded-lg border border-border bg-card shadow-lg overflow-hidden",
            variant === "field" ? "left-0 right-0" : "left-0 min-w-[160px]",
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <ul className="py-1">
            {TASK_STATUSES.map((s) => {
              const m = STATUS_META[s];
              const SIcon = m.icon;
              const isCurrent = s === value;
              return (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(s);
                      setOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-3 py-1.5 text-xs hover:bg-card-hover transition-colors",
                      isCurrent && "bg-card-hover",
                    )}
                  >
                    <SIcon
                      className={cn(
                        "h-3.5 w-3.5",
                        m.tone,
                        s === "in_progress" && "animate-spin",
                      )}
                    />
                    <span className={cn("flex-1 text-left", isCurrent ? "text-fg" : "text-fg-dim")}>
                      {m.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
