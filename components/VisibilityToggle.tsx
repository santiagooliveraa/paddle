"use client";

import { Lock, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export type Visibility = "shared" | "owner";

/**
 * Two-pill selector for visibility. Only renders if `canChange` (owner).
 * For non-owner users, returns null — items default to 'shared' from DB anyway.
 */
export function VisibilityToggle({
  value,
  onChange,
  canChange,
  size = "sm",
}: {
  value: Visibility;
  onChange: (v: Visibility) => void;
  canChange: boolean;
  size?: "sm" | "md";
}) {
  if (!canChange) return null;

  const px = size === "md" ? "px-3" : "px-2.5";
  const h = size === "md" ? "h-8" : "h-7";

  return (
    <div>
      <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
        Visibilidad
      </label>
      <div className="inline-flex rounded-full bg-bg-soft border border-border-soft p-0.5">
        <button
          type="button"
          onClick={() => onChange("shared")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full text-xs transition-colors",
            px,
            h,
            value === "shared"
              ? "bg-card text-fg shadow-sm"
              : "text-fg-muted hover:text-fg-dim",
          )}
        >
          <Users className="h-3.5 w-3.5" />
          Compartido
        </button>
        <button
          type="button"
          onClick={() => onChange("owner")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full text-xs transition-colors",
            px,
            h,
            value === "owner"
              ? "bg-accent text-bg shadow-sm"
              : "text-fg-muted hover:text-fg-dim",
          )}
        >
          <Lock className="h-3.5 w-3.5" />
          Solo yo
        </button>
      </div>
    </div>
  );
}

/** Small lock icon shown on cards when visibility is 'owner'. */
export function PrivateBadge({ className }: { className?: string }) {
  return (
    <span
      title="Solo tú lo ves"
      className={cn(
        "inline-flex items-center justify-center h-5 w-5 rounded-full bg-accent/20 text-accent",
        className,
      )}
    >
      <Lock className="h-3 w-3" />
    </span>
  );
}
