"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  CircleDot,
  Ban,
  Minus,
  Clock,
  type LucideIcon,
} from "lucide-react";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";
import { formatShortDateEs, cn } from "@/lib/utils";

export type ProgressItem = {
  description: string;
  time_minutes: number | null;
  status: "done" | "partial" | "blocked" | "skipped";
};

export type ProgressEntry = {
  id: string;
  user_id: string;
  entry_date: string;
  title: string;
  description: string;
  section: string | null;
  items: ProgressItem[];
  created_at: string;
  updated_at: string;
};

export type AuthorMap = Record<
  string,
  { email: string; isOwner: boolean }
>;

const STATUS_META: Record<
  ProgressItem["status"],
  { label: string; icon: LucideIcon; tone: string }
> = {
  done: { label: "Hecho", icon: Check, tone: "text-success" },
  partial: { label: "Parcial", icon: CircleDot, tone: "text-accent" },
  blocked: { label: "Bloqueado", icon: Ban, tone: "text-danger" },
  skipped: { label: "No hice", icon: Minus, tone: "text-fg-muted" },
};

export function ProgressTimeline({
  entries,
  authors,
}: {
  entries: ProgressEntry[];
  authors: AuthorMap;
}) {
  const [authorFilter, setAuthorFilter] = useState<string | "all">("all");

  const authorOptions = useMemo(() => {
    const ids = Array.from(new Set(entries.map((e) => e.user_id)));
    return ids.map((id) => ({
      id,
      label: authorHandle(authors[id]?.email ?? "?"),
    }));
  }, [entries, authors]);

  const filtered =
    authorFilter === "all"
      ? entries
      : entries.filter((e) => e.user_id === authorFilter);

  const grouped = useMemo(() => groupByDate(filtered), [filtered]);

  if (entries.length === 0) {
    return (
      <p className="text-sm text-fg-muted text-center py-12">
        Aún no hay entradas. Click en <strong className="text-fg">Nueva entrada</strong> para registrar la primera.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Author filter */}
      {authorOptions.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          <FilterChip
            active={authorFilter === "all"}
            onClick={() => setAuthorFilter("all")}
            label="Todos"
            count={entries.length}
          />
          {authorOptions.map((a) => (
            <FilterChip
              key={a.id}
              active={authorFilter === a.id}
              onClick={() => setAuthorFilter(a.id)}
              label={a.label}
              count={entries.filter((e) => e.user_id === a.id).length}
            />
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-sm text-fg-muted text-center py-8">
          Sin entradas para este filtro.
        </p>
      ) : (
        <div className="space-y-8">
          {grouped.map(([date, items]) => (
            <section key={date} className="space-y-3">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
                {formatShortDateEs(date)}
              </h3>
              <ul className="space-y-2">
                {items.map((entry) => (
                  <li key={entry.id}>
                    <EntryCard entry={entry} author={authors[entry.user_id]} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function EntryCard({
  entry,
  author,
}: {
  entry: ProgressEntry;
  author: { email: string; isOwner: boolean } | undefined;
}) {
  const totals = summarize(entry.items);
  const sectionMeta = entry.section
    ? SECTION_BY_SLUG[entry.section as SectionSlug]
    : null;

  return (
    <Link
      href={`/progress/${entry.id}`}
      className="block rounded-xl border border-border-soft bg-card hover:bg-card-hover hover:border-border transition-colors px-5 py-4"
    >
      <div className="flex items-start gap-4">
        <Avatar email={author?.email ?? ""} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium text-fg truncate">
              {entry.title}
            </span>
            {sectionMeta && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                · {sectionMeta.label}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-3 font-mono text-[11px] text-fg-muted">
            <span>{authorHandle(author?.email ?? "?")}</span>
            {totals.minutes > 0 && (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatMinutes(totals.minutes)}
              </span>
            )}
            <span>· {entry.items.length} {entry.items.length === 1 ? "tarea" : "tareas"}</span>
          </div>
          {entry.description && (
            <p className="mt-2 text-xs text-fg-dim line-clamp-2 whitespace-pre-wrap">
              {entry.description}
            </p>
          )}
          {entry.items.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {(["done", "partial", "blocked", "skipped"] as const).map((s) => {
                if (totals.byStatus[s] === 0) return null;
                const Icon = STATUS_META[s].icon;
                return (
                  <span
                    key={s}
                    className={cn(
                      "inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider",
                      STATUS_META[s].tone,
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    {totals.byStatus[s]} {STATUS_META[s].label}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 h-6 font-mono text-[11px] transition-colors border",
        active
          ? "bg-accent text-bg border-accent"
          : "bg-card border-border-soft text-fg-dim hover:text-fg hover:border-border",
      )}
    >
      {label}
      <span className={cn("tabular-nums", active ? "text-bg/70" : "text-fg-muted")}>
        {count}
      </span>
    </button>
  );
}

function Avatar({ email }: { email: string }) {
  const initial = (email || "?").charAt(0).toUpperCase();
  return (
    <div className="h-8 w-8 shrink-0 rounded-full bg-bg-soft border border-border-soft flex items-center justify-center text-xs font-mono text-fg-dim uppercase">
      {initial}
    </div>
  );
}

function authorHandle(email: string): string {
  return (email || "").split("@")[0] || "?";
}

function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function summarize(items: ProgressItem[]) {
  let minutes = 0;
  const byStatus: Record<ProgressItem["status"], number> = {
    done: 0,
    partial: 0,
    blocked: 0,
    skipped: 0,
  };
  for (const it of items) {
    if (it.time_minutes) minutes += it.time_minutes;
    byStatus[it.status]++;
  }
  return { minutes, byStatus };
}

function groupByDate(entries: ProgressEntry[]): Array<[string, ProgressEntry[]]> {
  const map = new Map<string, ProgressEntry[]>();
  for (const e of entries) {
    const key = e.entry_date;
    const arr = map.get(key) ?? [];
    arr.push(e);
    map.set(key, arr);
  }
  return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
}
