"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, ListChecks, X, Trash2, ChevronDown, Loader2 } from "lucide-react";
import {
  createTask,
  updateTask,
  setTaskStatus,
  deleteTask,
} from "@/lib/task-actions";
import { TASK_STATUSES, type TaskStatus } from "@/lib/task-types";
import { SECTIONS, type SectionSlug } from "@/lib/sections";
import { formatShortDateEs, cn } from "@/lib/utils";
import {
  VisibilityToggle,
  PrivateBadge,
  type Visibility,
} from "@/components/VisibilityToggle";
import { StatusPicker, STATUS_META } from "./StatusPicker";

export type Task = {
  id: string;
  title: string;
  description: string | null;
  section: SectionSlug | null;
  due_date: string | null;
  status: TaskStatus;
  visibility: Visibility;
  created_at: string;
};

const NEW_ID = "__new__";

export function TasksView({
  tasks,
  isOwner,
}: {
  tasks: Task[];
  isOwner: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | TaskStatus>("all");

  const counts = useMemo(() => {
    const c: Record<"all" | TaskStatus, number> = {
      all: tasks.length,
      todo: 0,
      in_progress: 0,
      blocked: 0,
      review: 0,
      done: 0,
      cancelled: 0,
    };
    for (const t of tasks) c[t.status]++;
    return c;
  }, [tasks]);

  const filtered = filter === "all" ? tasks : tasks.filter((t) => t.status === filter);

  const blank: Task = {
    id: NEW_ID,
    title: "",
    description: null,
    section: null,
    due_date: null,
    status: "todo",
    visibility: "shared",
    created_at: new Date().toISOString(),
  };
  const active =
    activeId === NEW_ID ? blank : tasks.find((t) => t.id === activeId) ?? null;

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
          Tareas {tasks.length > 0 && <span>· {tasks.length}</span>}
        </h2>
        <button
          type="button"
          onClick={() => setActiveId(NEW_ID)}
          className="inline-flex items-center gap-1 rounded-full border border-border-soft bg-card hover:bg-card-hover hover:border-border px-2.5 h-7 text-xs text-fg-dim hover:text-fg transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Nueva tarea
        </button>
      </header>

      {tasks.length === 0 ? (
        <button
          type="button"
          onClick={() => setActiveId(NEW_ID)}
          className="w-full rounded-xl border border-dashed border-border-soft bg-card/30 hover:bg-card/50 hover:border-border px-6 py-12 text-center text-fg-muted hover:text-fg-dim transition-colors text-sm"
        >
          <ListChecks className="h-5 w-5 mx-auto mb-2 opacity-60" />
          Sin tareas. Click para crear la primera.
        </button>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            <FilterChip
              active={filter === "all"}
              onClick={() => setFilter("all")}
              label="Todas"
              count={counts.all}
            />
            {TASK_STATUSES.map((s) => (
              <FilterChip
                key={s}
                active={filter === s}
                onClick={() => setFilter(s)}
                label={STATUS_META[s].label}
                count={counts[s]}
              />
            ))}
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-fg-muted text-center py-8">
              Ninguna tarea en este estado.
            </p>
          ) : (
            <ul className="rounded-xl border border-border-soft bg-card divide-y divide-border-soft">
              {filtered.map((t) => (
                <li key={t.id}>
                  <TaskRow task={t} onOpen={() => setActiveId(t.id)} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {active && (
        <TaskEditor
          task={active}
          isNew={active.id === NEW_ID}
          isOwner={isOwner}
          onClose={() => setActiveId(null)}
        />
      )}
    </section>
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

function TaskRow({ task, onOpen }: { task: Task; onOpen: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const sectionMeta = task.section
    ? SECTIONS.find((s) => s.slug === task.section)
    : null;

  const changeStatus = (s: TaskStatus) => {
    startTransition(async () => {
      try {
        await setTaskStatus(task.id, s);
        router.refresh();
      } catch (err) {
        alert((err as Error).message);
      }
    });
  };

  const hasDetails = !!task.description || !!sectionMeta || !!task.due_date;
  const isClosed = task.status === "done" || task.status === "cancelled";

  return (
    <div className={cn(isClosed && "opacity-60")}>
      <div className="flex items-center gap-3 px-5 py-3">
        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
          <StatusPicker
            value={task.status}
            onChange={changeStatus}
            disabled={pending}
          />
        </div>
        <button
          type="button"
          onClick={() => (hasDetails ? setExpanded((v) => !v) : onOpen())}
          className="flex-1 min-w-0 text-left flex items-center gap-3"
        >
          <span
            className={cn(
              "flex-1 truncate text-sm flex items-center gap-2",
              isClosed ? "line-through text-fg-dim" : "text-fg",
            )}
          >
            <span className="truncate">{task.title}</span>
            {task.visibility === "owner" && <PrivateBadge />}
          </span>
          {task.due_date && (
            <span className="font-mono text-[11px] text-fg-muted whitespace-nowrap">
              {formatShortDateEs(task.due_date)}
            </span>
          )}
          {sectionMeta && (
            <span className="hidden lg:inline-block font-mono text-[10px] uppercase tracking-wider text-fg-muted whitespace-nowrap">
              {sectionMeta.label}
            </span>
          )}
          {hasDetails && (
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 text-fg-muted transition-transform",
                expanded && "rotate-180",
              )}
            />
          )}
        </button>
        <button
          type="button"
          onClick={onOpen}
          className="font-mono text-[10px] uppercase tracking-wider text-fg-muted hover:text-fg-dim shrink-0"
        >
          Editar
        </button>
      </div>
      {expanded && hasDetails && (
        <div className="px-5 pb-3 pl-12 text-xs text-fg-dim space-y-1.5">
          {task.description && (
            <p className="whitespace-pre-wrap">{task.description}</p>
          )}
        </div>
      )}
    </div>
  );
}

function TaskEditor({
  task,
  isNew,
  isOwner,
  onClose,
}: {
  task: Task;
  isNew: boolean;
  isOwner: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [section, setSection] = useState<string>(task.section ?? "");
  const [dueDate, setDueDate] = useState(task.due_date ?? "");
  const [visibility, setVisibility] = useState<Visibility>(task.visibility);
  const [status, setStatusVal] = useState<TaskStatus>(task.status);
  const [pending, startTransition] = useTransition();

  const save = () => {
    startTransition(async () => {
      try {
        const payload = {
          title,
          description: description || null,
          section: section || null,
          due_date: dueDate || null,
          visibility,
        };
        if (isNew) {
          await createTask(payload);
          // If user picked a non-default status during creation, apply it after.
          // (createTask always inserts as 'todo'; we set the chosen status next.)
          if (status !== "todo") {
            // Note: we can't easily get the new id without modifying createTask.
            // Skip — user can change status from the row after creating.
          }
        } else {
          await updateTask(task.id, payload);
          if (status !== task.status) {
            await setTaskStatus(task.id, status);
          }
        }
        onClose();
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const remove = () => {
    if (!confirm("¿Borrar esta tarea?")) return;
    startTransition(async () => {
      try {
        await deleteTask(task.id);
        router.refresh();
        onClose();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-bg/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-xl w-full max-w-xl max-h-full flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-5 py-3 border-b border-border-soft flex items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
            {isNew ? "Nueva tarea" : "Editar tarea"}
          </span>
          <div className="flex-1" />
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="p-1 rounded text-fg-muted hover:text-fg hover:bg-card-hover"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="¿Qué hay que hacer?"
            maxLength={200}
            autoFocus={isNew}
            className="w-full bg-transparent border-0 outline-none text-xl font-semibold text-fg placeholder:text-fg-muted"
          />
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
              Detalles (opcional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Contexto, sub-pasos, links…"
              className="w-full rounded-md bg-bg-soft border border-border-soft px-3 py-2 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border resize-none"
            />
          </div>
          {!isNew && (
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
                Estado
              </label>
              <StatusPicker
                value={status}
                onChange={setStatusVal}
                variant="field"
              />
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
                Fecha límite (opcional)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm focus:outline-none focus:border-border"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
                Sección (opcional)
              </label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm focus:outline-none focus:border-border"
              >
                <option value="">— Sin sección —</option>
                {SECTIONS.filter((s) => s.slug !== "dashboard").map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <VisibilityToggle
            value={visibility}
            onChange={setVisibility}
            canChange={isOwner}
          />
        </div>

        <footer className="px-5 py-3 border-t border-border-soft flex items-center gap-2">
          {!isNew && (
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              aria-label="Borrar tarea"
              className="p-2 rounded-md text-fg-muted hover:text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <div className="flex-1" />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 h-8 text-xs text-fg-dim hover:text-fg transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={save}
            disabled={pending || !title.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-4 h-8 text-xs font-medium hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pending && <Loader2 className="h-3 w-3 animate-spin" />}
            {isNew ? "Crear" : "Guardar"}
          </button>
        </footer>
      </div>
    </div>
  );
}
