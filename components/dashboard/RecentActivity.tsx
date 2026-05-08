import Link from "next/link";
import {
  Upload,
  StickyNote,
  Users as UsersIcon,
  ListChecks,
  Activity,
  type LucideIcon,
} from "lucide-react";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";
import { timeAgo } from "@/lib/files";

export type ActivityKind = "file" | "note" | "meeting" | "task" | "entry";

export type ActivityRow = {
  kind: ActivityKind;
  id: string;
  title: string;
  section: SectionSlug;
  created_at: string;
  author: string;
};

const KIND_META: Record<ActivityKind, { icon: LucideIcon; verb: string }> = {
  file: { icon: Upload, verb: "subió archivo" },
  note: { icon: StickyNote, verb: "escribió nota" },
  meeting: { icon: UsersIcon, verb: "registró reunión" },
  task: { icon: ListChecks, verb: "creó tarea" },
  entry: { icon: Activity, verb: "publicó progreso" },
};

export function RecentActivity({ items }: { items: ActivityRow[] }) {
  if (items.length === 0) {
    return (
      <section className="rounded-xl border border-border-soft bg-card">
        <header className="px-5 pt-4 pb-3">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
            Actividad reciente
          </h2>
        </header>
        <p className="px-5 py-8 text-sm text-fg-muted text-center">
          Aún sin actividad.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-border-soft bg-card">
      <header className="px-5 pt-4 pb-3">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
          Actividad reciente
        </h2>
      </header>
      <ul className="divide-y divide-border-soft">
        {items.map((item) => {
          const meta = KIND_META[item.kind];
          const Icon = meta.icon;
          const sectionMeta = SECTION_BY_SLUG[item.section];
          const handle = item.author?.split("@")[0] ?? "";
          return (
            <li key={`${item.kind}-${item.id}`}>
              <Link
                href={
                  item.kind === "entry"
                    ? `/progress/${item.id}`
                    : sectionMeta?.href ?? "/"
                }
                className="flex items-center gap-3 px-5 py-3 hover:bg-card-hover transition-colors"
              >
                <Icon className="h-4 w-4 shrink-0 text-fg-muted" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-fg truncate">
                    {item.title}
                  </div>
                  <div className="font-mono text-[10px] text-fg-muted uppercase tracking-wider mt-0.5">
                    {handle && <span>{handle} · </span>}
                    {meta.verb}
                  </div>
                </div>
                <span className="hidden md:inline-block font-mono text-[10px] uppercase tracking-wider text-fg-muted whitespace-nowrap">
                  {sectionMeta?.label ?? item.section}
                </span>
                <span className="font-mono text-[11px] text-fg-muted whitespace-nowrap min-w-[60px] text-right">
                  {timeAgo(item.created_at)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
