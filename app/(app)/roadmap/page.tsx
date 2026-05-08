import { ListChecks } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserOrNull } from "@/lib/auth";
import { TasksView, type Task } from "@/components/tasks/TasksView";
import { SECTION_BY_SLUG } from "@/lib/sections";

export default async function RoadmapPage() {
  const meta = SECTION_BY_SLUG.roadmap;
  const supabase = await createClient();
  const me = (await getCurrentUserOrNull()) ?? { id: "", email: "", isOwner: false };

  const { data, error } = await supabase
    .from("tasks")
    .select(
      "id, title, description, section, due_date, status, visibility, created_at",
    )
    .order("status", { ascending: true })
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  const tasks: Task[] = (data ?? []) as Task[];

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-card border border-border-soft flex items-center justify-center">
              <ListChecks className="h-4 w-4 text-fg-dim" />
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
          {tasks.length} {tasks.length === 1 ? "tarea" : "tareas"}
        </div>
      </header>

      {error ? (
        <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-sm">
          <div className="font-medium mb-1">No se pudo cargar</div>
          <p className="text-fg-dim">{error.message}</p>
        </div>
      ) : (
        <TasksView tasks={tasks} isOwner={me.isOwner} />
      )}
    </div>
  );
}
