import { Activity } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  ProgressTimeline,
  type ProgressEntry,
  type AuthorMap,
} from "@/components/progress/ProgressTimeline";
import { NewEntryButton } from "@/components/progress/ProgressEntryEditor";
import { SECTION_BY_SLUG } from "@/lib/sections";

export default async function ProgressPage() {
  const meta = SECTION_BY_SLUG.progress;
  const supabase = await createClient();

  const [entriesRes, profilesRes] = await Promise.all([
    supabase
      .from("progress_entries")
      .select(
        "id, user_id, entry_date, title, description, section, items, created_at, updated_at",
      )
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, email, role"),
  ]);

  const entries: ProgressEntry[] = (entriesRes.data ?? []) as ProgressEntry[];
  const authors: AuthorMap = Object.fromEntries(
    (profilesRes.data ?? []).map((p) => [
      p.id,
      { email: p.email, isOwner: p.role === "owner" },
    ]),
  );

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-card border border-border-soft flex items-center justify-center">
              <Activity className="h-4 w-4 text-fg-dim" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {meta.label}
            </h1>
          </div>
          <p className="mt-2 text-fg-dim text-sm max-w-xl">
            {meta.description}
          </p>
        </div>
        <NewEntryButton />
      </header>

      {entriesRes.error ? (
        <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-sm">
          <div className="font-medium mb-1">No se pudo cargar</div>
          <p className="text-fg-dim">{entriesRes.error.message}</p>
        </div>
      ) : (
        <ProgressTimeline entries={entries} authors={authors} />
      )}
    </div>
  );
}
