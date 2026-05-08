import Link from "next/link";
import {
  Search,
  FileText,
  StickyNote,
  Users,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";
import { formatShortDateEs, cn } from "@/lib/utils";

type SP = Promise<{ q?: string }>;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SP;
}) {
  const sp = await searchParams;
  const raw = (sp.q ?? "").trim();
  const supabase = await createClient();

  if (!raw) {
    return (
      <div className="space-y-6">
        <Header q="" />
        <p className="text-sm text-fg-muted text-center py-12">
          Escribe arriba para buscar en toda la app.
        </p>
      </div>
    );
  }

  const escaped = raw.replace(/[%_\\]/g, (c) => `\\${c}`);
  const pat = `%${escaped}%`;

  const [filesRes, notesRes, meetingsRes, tasksRes] = await Promise.all([
    supabase
      .from("files")
      .select("id, section, name, notes, kind, tags, created_at")
      .or(`name.ilike.${pat},notes.ilike.${pat}`)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("notes")
      .select("id, section, title, content, updated_at")
      .or(`title.ilike.${pat},content.ilike.${pat}`)
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("meetings")
      .select("id, title, meeting_date, notes")
      .or(`title.ilike.${pat},notes.ilike.${pat}`)
      .order("meeting_date", { ascending: false })
      .limit(30),
    supabase
      .from("tasks")
      .select("id, title, description, section, due_date, status")
      .or(`title.ilike.${pat},description.ilike.${pat}`)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const total =
    (filesRes.data?.length ?? 0) +
    (notesRes.data?.length ?? 0) +
    (meetingsRes.data?.length ?? 0) +
    (tasksRes.data?.length ?? 0);

  return (
    <div className="space-y-8">
      <Header q={raw} total={total} />

      {total === 0 && (
        <p className="text-sm text-fg-muted text-center py-12">
          No hay resultados para «{raw}».
        </p>
      )}

      {filesRes.data && filesRes.data.length > 0 && (
        <ResultGroup
          icon={FileText}
          label="Archivos"
          count={filesRes.data.length}
        >
          <ul className="rounded-xl border border-border-soft bg-card divide-y divide-border-soft">
            {filesRes.data.map((f) => (
              <li key={f.id}>
                <Link
                  href={SECTION_BY_SLUG[f.section as SectionSlug].href}
                  className="block px-5 py-3 hover:bg-card-hover transition-colors"
                >
                  <div className="text-sm font-medium text-fg truncate">
                    <Highlight text={f.name} q={raw} />
                  </div>
                  <div className="mt-1 flex items-center gap-3 font-mono text-[10px] text-fg-muted uppercase tracking-wider">
                    <span>{f.kind}</span>
                    <span>·</span>
                    <span>{SECTION_BY_SLUG[f.section as SectionSlug].label}</span>
                  </div>
                  {f.notes && (
                    <p className="mt-1 text-xs text-fg-dim line-clamp-2">
                      <Highlight text={f.notes} q={raw} />
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </ResultGroup>
      )}

      {notesRes.data && notesRes.data.length > 0 && (
        <ResultGroup
          icon={StickyNote}
          label="Notas"
          count={notesRes.data.length}
        >
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {notesRes.data.map((n) => (
              <li key={n.id}>
                <Link
                  href={SECTION_BY_SLUG[n.section as SectionSlug].href}
                  className="block rounded-xl border border-border-soft bg-card hover:bg-card-hover hover:border-border transition-colors px-4 py-3"
                >
                  <div className="text-sm font-medium text-fg truncate">
                    <Highlight text={n.title} q={raw} />
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-fg-muted uppercase tracking-wider">
                    {SECTION_BY_SLUG[n.section as SectionSlug].label}
                  </div>
                  {n.content && (
                    <p className="mt-1.5 text-xs text-fg-dim line-clamp-3">
                      <Highlight text={n.content} q={raw} />
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </ResultGroup>
      )}

      {meetingsRes.data && meetingsRes.data.length > 0 && (
        <ResultGroup
          icon={Users}
          label="Reuniones"
          count={meetingsRes.data.length}
        >
          <ul className="rounded-xl border border-border-soft bg-card divide-y divide-border-soft">
            {meetingsRes.data.map((m) => (
              <li key={m.id}>
                <Link
                  href="/meetings"
                  className="block px-5 py-3 hover:bg-card-hover transition-colors"
                >
                  <div className="text-sm font-medium text-fg">
                    <Highlight text={m.title} q={raw} />
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-fg-muted">
                    {formatShortDateEs(m.meeting_date)}
                  </div>
                  {m.notes && (
                    <p className="mt-1 text-xs text-fg-dim line-clamp-2">
                      <Highlight text={m.notes} q={raw} />
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </ResultGroup>
      )}

      {tasksRes.data && tasksRes.data.length > 0 && (
        <ResultGroup
          icon={ListChecks}
          label="Tareas"
          count={tasksRes.data.length}
        >
          <ul className="rounded-xl border border-border-soft bg-card divide-y divide-border-soft">
            {tasksRes.data.map((t) => (
              <li key={t.id}>
                <Link
                  href="/roadmap"
                  className="block px-5 py-3 hover:bg-card-hover transition-colors flex items-center gap-3"
                >
                  <span
                    className={cn(
                      "shrink-0 h-2 w-2 rounded-full",
                      t.status === "done" && "bg-success",
                      t.status === "in_progress" && "bg-accent",
                      t.status === "todo" && "bg-fg-muted",
                    )}
                  />
                  <div className="flex-1 min-w-0">
                    <div
                      className={cn(
                        "text-sm font-medium",
                        t.status === "done"
                          ? "line-through text-fg-dim"
                          : "text-fg",
                      )}
                    >
                      <Highlight text={t.title} q={raw} />
                    </div>
                    {t.description && (
                      <p className="mt-0.5 text-xs text-fg-dim line-clamp-2">
                        <Highlight text={t.description} q={raw} />
                      </p>
                    )}
                  </div>
                  {t.due_date && (
                    <span className="font-mono text-[10px] text-fg-muted whitespace-nowrap">
                      {formatShortDateEs(t.due_date)}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </ResultGroup>
      )}
    </div>
  );
}

function Header({ q, total }: { q: string; total?: number }) {
  return (
    <header className="flex items-start justify-between gap-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-md bg-card border border-border-soft flex items-center justify-center">
            <Search className="h-4 w-4 text-fg-dim" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {q ? `Resultados para «${q}»` : "Buscar"}
          </h1>
        </div>
        {q && total !== undefined && (
          <p className="mt-2 text-fg-dim text-sm">
            {total === 0
              ? "Sin resultados"
              : `${total} ${total === 1 ? "coincidencia" : "coincidencias"} en la marca`}
          </p>
        )}
      </div>
    </header>
  );
}

function ResultGroup({
  icon: Icon,
  label,
  count,
  children,
}: {
  icon: LucideIcon;
  label: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-3 flex items-center gap-2">
        <Icon className="h-3 w-3" />
        {label} · {count}
      </h2>
      {children}
    </section>
  );
}

/** Bold the matched substring inline, escaping regex specials. */
function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${safe})`, "gi");
  const parts = text.split(re);
  return (
    <>
      {parts.map((part, i) =>
        re.test(part) ? (
          <mark
            key={i}
            className="bg-accent/20 text-fg px-0.5 rounded-sm"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}
