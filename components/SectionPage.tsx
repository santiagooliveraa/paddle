import { createClient } from "@/lib/supabase/server";
import { getCurrentUserOrNull } from "@/lib/auth";
import {
  SectionFilesView,
  type FileWithUrl,
} from "@/components/files/SectionFilesView";
import {
  SectionNotesView,
  type Note,
} from "@/components/notes/SectionNotesView";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";
import type { FileKind } from "@/types";

const BUCKET = "paddle";
const SIGN_TTL = 60 * 60 * 24; // 24h — keeps thumbnails warm in browser cache between visits

/**
 * Server-rendered body for every section page.
 * Fetches notes + files in parallel, signs file URLs in batch, and renders
 * the section header followed by the notes panel and the files area.
 */
export async function SectionPage({ section }: { section: SectionSlug }) {
  const meta = SECTION_BY_SLUG[section];
  const supabase = await createClient();
  const me = (await getCurrentUserOrNull()) ?? { id: "", email: "", isOwner: false };

  const [filesRes, notesRes] = await Promise.all([
    supabase
      .from("files")
      .select(
        "id, name, kind, storage_path, size_bytes, notes, tags, visibility, created_at",
      )
      .eq("section", section)
      .is("progress_entry_id", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("notes")
      .select("id, title, content, visibility, created_at, updated_at")
      .eq("section", section)
      .order("updated_at", { ascending: false }),
  ]);

  if (filesRes.error) return <ErrorState message={filesRes.error.message} />;
  if (notesRes.error) return <ErrorState message={notesRes.error.message} />;

  const files = await attachSignedUrls(supabase, filesRes.data ?? []);
  const notes: Note[] = notesRes.data ?? [];
  const Icon = meta.icon;

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-card border border-border-soft flex items-center justify-center">
              <Icon className="h-4 w-4 text-fg-dim" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {meta.label}
            </h1>
          </div>
          <p className="mt-2 text-fg-dim text-sm max-w-xl">
            {meta.description}
          </p>
        </div>

        <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted whitespace-nowrap text-right">
          <div>
            {files.length} {files.length === 1 ? "archivo" : "archivos"}
          </div>
          {notes.length > 0 && (
            <div className="mt-0.5">
              {notes.length} {notes.length === 1 ? "nota" : "notas"}
            </div>
          )}
        </div>
      </header>

      <SectionNotesView section={section} notes={notes} isOwner={me.isOwner} />
      <SectionFilesView section={section} files={files} isOwner={me.isOwner} />
    </div>
  );
}

type FileRow = {
  id: string;
  name: string;
  kind: string;
  storage_path: string;
  size_bytes: number;
  notes: string | null;
  tags: string[];
  visibility: "shared" | "owner";
  created_at: string;
};

async function attachSignedUrls(
  supabase: Awaited<ReturnType<typeof createClient>>,
  rows: FileRow[],
): Promise<FileWithUrl[]> {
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
    notes: r.notes,
    tags: r.tags,
    visibility: r.visibility,
    created_at: r.created_at,
    signedUrl: urlByPath.get(r.storage_path) ?? null,
  }));
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-sm text-fg">
      <div className="font-medium mb-1">No se pudo cargar la sección</div>
      <p className="text-fg-dim">{message}</p>
    </div>
  );
}
