import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CircleDot,
  Ban,
  Minus,
  Clock,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserOrNull } from "@/lib/auth";
import {
  EditEntryButton,
  type EditableEntry,
} from "@/components/progress/ProgressEntryEditor";
import {
  CommentsThread,
  type Comment,
} from "@/components/progress/CommentsThread";
import {
  EvaluationPanel,
  type Evaluation,
} from "@/components/progress/EvaluationPanel";
import {
  EntryAttachments,
  type Attachment,
} from "@/components/progress/EntryAttachments";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";
import { formatShortDateEs, cn } from "@/lib/utils";
import type { ProgressItem } from "@/components/progress/ProgressTimeline";
import type { FileKind } from "@/types";

const BUCKET = "paddle";
const SIGN_TTL = 60 * 60 * 24; // 24h

const STATUS_META: Record<
  ProgressItem["status"],
  { label: string; icon: LucideIcon; tone: string }
> = {
  done: { label: "Hecho", icon: Check, tone: "text-success" },
  partial: { label: "Parcial", icon: CircleDot, tone: "text-accent" },
  blocked: { label: "Bloqueado", icon: Ban, tone: "text-danger" },
  skipped: { label: "No hice", icon: Minus, tone: "text-fg-muted" },
};

export default async function ProgressDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const me = (await getCurrentUserOrNull()) ?? { id: "", email: "", isOwner: false };

  const { data: entry, error } = await supabase
    .from("progress_entries")
    .select(
      "id, user_id, entry_date, title, description, section, items, created_at, updated_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !entry) notFound();

  const [commentsRes, profilesRes, evalRes, filesRes] = await Promise.all([
    supabase
      .from("progress_comments")
      .select("id, user_id, content, created_at")
      .eq("entry_id", id)
      .order("created_at", { ascending: true }),
    supabase.from("profiles").select("id, email, role"),
    me.isOwner
      ? supabase
          .from("progress_evaluations")
          .select("rating, private_note, updated_at")
          .eq("entry_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("files")
      .select("id, name, kind, storage_path, size_bytes, created_at")
      .eq("progress_entry_id", id)
      .order("created_at", { ascending: false }),
  ]);

  const attachments = await attachUrls(supabase, filesRes.data ?? []);

  const items = (entry.items as ProgressItem[]) ?? [];
  const totals = summarize(items);
  const sectionMeta = entry.section
    ? SECTION_BY_SLUG[entry.section as SectionSlug]
    : null;
  const authors = Object.fromEntries(
    (profilesRes.data ?? []).map((p) => [
      p.id,
      { email: p.email as string, isOwner: (p.role as string) === "owner" },
    ]),
  );
  const author = authors[entry.user_id];
  const handle = (author?.email ?? "?").split("@")[0];

  const editable: EditableEntry = {
    id: entry.id,
    entry_date: entry.entry_date,
    title: entry.title,
    description: entry.description,
    section: entry.section,
    items,
  };

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <Link
        href="/progress"
        className="inline-flex items-center gap-1.5 text-xs text-fg-dim hover:text-fg"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver al progreso
      </Link>

      <header className="space-y-3">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">
            {entry.title}
          </h1>
          <EditEntryButton entry={editable} />
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-fg-muted">
          <span className="text-fg-dim">{handle}</span>
          {author?.isOwner && (
            <span className="px-1.5 rounded bg-accent/20 text-accent text-[9px]">
              OWNER
            </span>
          )}
          <span>·</span>
          <span>{formatShortDateEs(entry.entry_date)}</span>
          {sectionMeta && (
            <>
              <span>·</span>
              <Link
                href={sectionMeta.href}
                className="hover:text-fg-dim uppercase tracking-wider"
              >
                {sectionMeta.label}
              </Link>
            </>
          )}
          {totals.minutes > 0 && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatMinutes(totals.minutes)}
              </span>
            </>
          )}
        </div>
      </header>

      {entry.description && (
        <section>
          <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-2">
            Contexto
          </h2>
          <p className="text-sm text-fg whitespace-pre-wrap leading-relaxed">
            {entry.description}
          </p>
        </section>
      )}

      <section>
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-3">
          Tareas del día · {items.length}
        </h2>
        {items.length === 0 ? (
          <p className="text-sm text-fg-muted">Sin tareas registradas.</p>
        ) : (
          <ul className="rounded-xl border border-border-soft bg-card divide-y divide-border-soft">
            {items.map((it, i) => {
              const Icon = STATUS_META[it.status].icon;
              return (
                <li
                  key={i}
                  className="flex items-center gap-3 px-5 py-3"
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      STATUS_META[it.status].tone,
                    )}
                  />
                  <span className="flex-1 text-sm text-fg">
                    {it.description}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                    {STATUS_META[it.status].label}
                  </span>
                  {it.time_minutes !== null && it.time_minutes > 0 && (
                    <span className="font-mono text-[11px] text-fg-muted whitespace-nowrap min-w-[50px] text-right tabular-nums">
                      {formatMinutes(it.time_minutes)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <EntryAttachments entryId={entry.id} attachments={attachments} />

      {me.isOwner && (
        <EvaluationPanel
          entryId={entry.id}
          initial={evalRes.data ? (evalRes.data as Evaluation) : null}
        />
      )}

      <CommentsThread
        entryId={entry.id}
        comments={(commentsRes.data ?? []) as Comment[]}
        authors={authors}
        currentUserId={me.id}
      />
    </div>
  );
}

type FileRow = {
  id: string;
  name: string;
  kind: string;
  storage_path: string;
  size_bytes: number;
};

async function attachUrls(
  supabase: Awaited<ReturnType<typeof createClient>>,
  rows: FileRow[],
): Promise<Attachment[]> {
  if (rows.length === 0) return [];
  const paths = rows.map((r) => r.storage_path);
  const { data: signed } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, SIGN_TTL);
  const urlByPath = new Map<string, string>();
  for (const s of signed ?? []) {
    if (s.signedUrl && s.path) urlByPath.set(s.path, s.signedUrl);
  }
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    kind: r.kind as FileKind,
    storage_path: r.storage_path,
    size_bytes: r.size_bytes,
    signedUrl: urlByPath.get(r.storage_path) ?? null,
  }));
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
  for (const it of items) if (it.time_minutes) minutes += it.time_minutes;
  return { minutes };
}
