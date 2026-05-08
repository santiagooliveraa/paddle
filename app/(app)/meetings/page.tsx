import { Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserOrNull } from "@/lib/auth";
import {
  MeetingsView,
  type Meeting,
} from "@/components/meetings/MeetingsView";
import { SECTION_BY_SLUG } from "@/lib/sections";

export default async function MeetingsPage() {
  const meta = SECTION_BY_SLUG.meetings;
  const supabase = await createClient();
  const me = (await getCurrentUserOrNull()) ?? { id: "", email: "", isOwner: false };

  const { data, error } = await supabase
    .from("meetings")
    .select(
      "id, title, meeting_date, attendees, notes, action_items, visibility, created_at",
    )
    .order("meeting_date", { ascending: false });

  const meetings: Meeting[] = (data ?? []) as Meeting[];

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-card border border-border-soft flex items-center justify-center">
              <Users className="h-4 w-4 text-fg-dim" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">
              {meta.label}
            </h1>
          </div>
          <p className="mt-2 text-fg-dim text-sm max-w-xl">
            {meta.description}
          </p>
        </div>
        <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-fg-muted whitespace-nowrap">
          {meetings.length}{" "}
          {meetings.length === 1 ? "reunión" : "reuniones"}
        </div>
      </header>

      {error ? (
        <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-sm">
          <div className="font-medium mb-1">No se pudo cargar</div>
          <p className="text-fg-dim">{error.message}</p>
        </div>
      ) : (
        <MeetingsView meetings={meetings} isOwner={me.isOwner} />
      )}
    </div>
  );
}
