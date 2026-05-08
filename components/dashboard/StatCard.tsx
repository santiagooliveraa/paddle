import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  hintTone?: "muted" | "success" | "accent";
  icon: LucideIcon;
  valueAccent?: boolean;
};

export function StatCard({
  label,
  value,
  hint,
  hintTone = "muted",
  icon: Icon,
  valueAccent,
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-border-soft bg-card px-5 py-5 hover:border-border transition-colors">
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-fg-muted">
          {label}
        </span>
        <Icon className="h-4 w-4 text-fg-muted" />
      </div>
      <div
        className={cn(
          "mt-3 text-4xl font-semibold tracking-tight tabular-nums",
          valueAccent ? "text-accent" : "text-fg",
        )}
      >
        {value}
      </div>
      {hint && (
        <div
          className={cn(
            "mt-1 font-mono text-[11px]",
            hintTone === "success" && "text-success",
            hintTone === "accent" && "text-accent",
            hintTone === "muted" && "text-fg-muted",
          )}
        >
          {hint}
        </div>
      )}
    </div>
  );
}
