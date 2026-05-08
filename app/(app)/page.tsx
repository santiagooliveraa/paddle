import {
  FileText,
  ListChecks,
  StickyNote,
  Users as UsersIcon,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { Roadmap } from "@/components/dashboard/Roadmap";
import { QuickAccess } from "@/components/dashboard/QuickAccess";
import { formatLongDate, greetingEs } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserOrNull } from "@/lib/auth";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";
import type { ActivityRow } from "@/components/dashboard/RecentActivity";
import type { RoadmapItem } from "@/components/dashboard/Roadmap";
import type { QuickAccessItem } from "@/components/dashboard/QuickAccess";

const ACTIVE_TASK_STATUSES = ["todo", "in_progress", "review", "blocked"];

export default async function DashboardPage() {
  const now = new Date();
  const supabase = await createClient();
  const me = (await getCurrentUserOrNull()) ?? {
    id: "",
    email: "",
    isOwner: false,
  };

  const filesCountP = supabase
    .from("files")
    .select("*", { count: "exact", head: true })
    .is("progress_entry_id", null)
    .is("expense_id", null);
  const tasksActiveCountP = supabase
    .from("tasks")
    .select("*", { count: "exact", head: true })
    .in("status", ACTIVE_TASK_STATUSES);
  const notesCountP = supabase
    .from("notes")
    .select("*", { count: "exact", head: true });
  const meetingsCountP = supabase
    .from("meetings")
    .select("*", { count: "exact", head: true });

  const recentFilesP = supabase
    .from("files")
    .select("id, name, section, created_at, user_id")
    .is("progress_entry_id", null)
    .is("expense_id", null)
    .order("created_at", { ascending: false })
    .limit(8);
  const recentNotesP = supabase
    .from("notes")
    .select("id, title, section, created_at, user_id")
    .order("created_at", { ascending: false })
    .limit(8);
  const recentMeetingsP = supabase
    .from("meetings")
    .select("id, title, created_at, user_id")
    .order("created_at", { ascending: false })
    .limit(8);
  const recentTasksP = supabase
    .from("tasks")
    .select("id, title, section, created_at, user_id")
    .order("created_at", { ascending: false })
    .limit(8);
  const recentEntriesP = supabase
    .from("progress_entries")
    .select("id, title, section, created_at, user_id")
    .order("created_at", { ascending: false })
    .limit(8);
  const upcomingTasksP = supabase
    .from("tasks")
    .select("id, title, due_date, status")
    .in("status", ACTIVE_TASK_STATUSES)
    .not("due_date", "is", null)
    .order("due_date", { ascending: true })
    .limit(6);
  const profilesP = supabase.from("profiles").select("id, email");

  const [
    filesCount,
    tasksActiveCount,
    notesCount,
    meetingsCount,
    recentFiles,
    recentNotes,
    recentMeetings,
    recentTasks,
    recentEntries,
    upcomingTasks,
    profiles,
  ] = await Promise.all([
    filesCountP,
    tasksActiveCountP,
    notesCountP,
    meetingsCountP,
    recentFilesP,
    recentNotesP,
    recentMeetingsP,
    recentTasksP,
    recentEntriesP,
    upcomingTasksP,
    profilesP,
  ]);

  const emailById = new Map(
    (profiles.data ?? []).map((p) => [p.id as string, p.email as string]),
  );

  // Build merged activity feed
  const activity: ActivityRow[] = [
    ...(recentFiles.data ?? []).map((r) => ({
      kind: "file" as const,
      id: r.id as string,
      title: r.name as string,
      section: r.section as SectionSlug,
      created_at: r.created_at as string,
      author: emailById.get(r.user_id as string) ?? "",
    })),
    ...(recentNotes.data ?? []).map((r) => ({
      kind: "note" as const,
      id: r.id as string,
      title: r.title as string,
      section: r.section as SectionSlug,
      created_at: r.created_at as string,
      author: emailById.get(r.user_id as string) ?? "",
    })),
    ...(recentMeetings.data ?? []).map((r) => ({
      kind: "meeting" as const,
      id: r.id as string,
      title: r.title as string,
      section: "meetings" as SectionSlug,
      created_at: r.created_at as string,
      author: emailById.get(r.user_id as string) ?? "",
    })),
    ...(recentTasks.data ?? []).map((r) => ({
      kind: "task" as const,
      id: r.id as string,
      title: r.title as string,
      section: (r.section as SectionSlug | null) ?? "roadmap",
      created_at: r.created_at as string,
      author: emailById.get(r.user_id as string) ?? "",
    })),
    ...(recentEntries.data ?? []).map((r) => ({
      kind: "entry" as const,
      id: r.id as string,
      title: r.title as string,
      section: "progress" as SectionSlug,
      created_at: r.created_at as string,
      author: emailById.get(r.user_id as string) ?? "",
    })),
  ]
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 8);

  const roadmap: RoadmapItem[] = (upcomingTasks.data ?? []).map((t) => ({
    id: t.id as string,
    title: t.title as string,
    due_date: t.due_date as string,
    status: t.status as RoadmapItem["status"],
  }));

  // Quick access: 4 sections with most recent activity
  const lastActivityBySection = new Map<SectionSlug, string>();
  for (const a of activity) {
    if (a.section === "progress") continue;
    if (!lastActivityBySection.has(a.section)) {
      lastActivityBySection.set(a.section, a.created_at);
    }
  }
  const quickAccess: QuickAccessItem[] = Array.from(
    lastActivityBySection.entries(),
  )
    .slice(0, 4)
    .map(([slug, created_at]) => ({ slug, lastActivity: created_at }));

  const totalActivity = activity.length;
  const isEmpty = (filesCount.count ?? 0) === 0 && totalActivity === 0;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">
          {greetingEs(now)}
          {me.email && (
            <span className="text-fg-muted font-normal">
              , {me.email.split("@")[0]}
            </span>
          )}
        </h1>
        <p className="mt-1 font-mono text-xs text-fg-muted">
          {formatLongDate(now, "es-ES")}
        </p>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Archivos"
          value={filesCount.count ?? 0}
          icon={FileText}
        />
        <StatCard
          label="Tareas activas"
          value={tasksActiveCount.count ?? 0}
          icon={ListChecks}
          valueAccent={(tasksActiveCount.count ?? 0) > 0}
        />
        <StatCard
          label="Notas"
          value={notesCount.count ?? 0}
          icon={StickyNote}
        />
        <StatCard
          label="Reuniones"
          value={meetingsCount.count ?? 0}
          icon={UsersIcon}
        />
      </div>

      {isEmpty ? (
        <EmptyDashboard isOwner={me.isOwner} />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RecentActivity items={activity} />
            <Roadmap items={roadmap} />
          </div>
          {quickAccess.length > 0 && <QuickAccess items={quickAccess} />}
        </>
      )}
    </div>
  );
}

function EmptyDashboard({ isOwner }: { isOwner: boolean }) {
  return (
    <div className="rounded-xl border border-dashed border-border-soft bg-card/30 px-8 py-16 text-center">
      <h2 className="text-lg font-semibold text-fg">Todo limpio · empezamos de cero</h2>
      <p className="mt-2 text-sm text-fg-dim max-w-md mx-auto">
        Sube tus primeros archivos, escribe notas, registra una reunión o crea
        una tarea desde el menú lateral. Acá vas a ver actividad reciente,
        próximos hitos y accesos rápidos.
      </p>
      {isOwner && (
        <p className="mt-4 font-mono text-[11px] text-fg-muted">
          Como owner, también tienes <strong>Mis Gastos</strong> en el sidebar.
        </p>
      )}
    </div>
  );
}
