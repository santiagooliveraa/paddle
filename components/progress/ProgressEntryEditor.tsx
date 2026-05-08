"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  X,
  Trash2,
  Loader2,
  Check,
  CircleDot,
  Ban,
  Minus,
} from "lucide-react";
import {
  createEntry,
  updateEntry,
  deleteEntry,
  type ProgressItemInput,
} from "@/lib/progress-actions";
import { SECTIONS } from "@/lib/sections";
import { cn } from "@/lib/utils";

type Status = ProgressItemInput["status"];

const STATUS_META: Record<
  Status,
  { label: string; icon: typeof Check; tone: string }
> = {
  done: { label: "Hecho", icon: Check, tone: "text-success" },
  partial: { label: "Parcial", icon: CircleDot, tone: "text-accent" },
  blocked: { label: "Bloqueado", icon: Ban, tone: "text-danger" },
  skipped: { label: "No hice", icon: Minus, tone: "text-fg-muted" },
};

export type EditableEntry = {
  id: string;
  entry_date: string;
  title: string;
  description: string;
  section: string | null;
  items: ProgressItemInput[];
};

const NEW_ID = "__new__";

export function NewEntryButton({
  defaultDate,
}: {
  defaultDate?: string;
}) {
  const [open, setOpen] = useState(false);
  const today = defaultDate ?? new Date().toISOString().slice(0, 10);
  const blank: EditableEntry = {
    id: NEW_ID,
    entry_date: today,
    title: "",
    description: "",
    section: null,
    items: [{ description: "", time_minutes: null, status: "done" }],
  };
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-4 h-9 text-sm font-medium hover:brightness-95 transition"
      >
        <Plus className="h-4 w-4" />
        Nueva entrada
      </button>
      {open && (
        <ProgressEntryEditor
          entry={blank}
          isNew
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

export function EditEntryButton({
  entry,
  className,
}: {
  entry: EditableEntry;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "rounded-md px-3 h-8 text-xs text-fg-dim hover:text-fg hover:bg-card-hover transition-colors",
          className,
        )}
      >
        Editar
      </button>
      {open && (
        <ProgressEntryEditor
          entry={entry}
          isNew={false}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function ProgressEntryEditor({
  entry,
  isNew,
  onClose,
}: {
  entry: EditableEntry;
  isNew: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [date, setDate] = useState(entry.entry_date);
  const [title, setTitle] = useState(entry.title);
  const [description, setDescription] = useState(entry.description);
  const [section, setSection] = useState(entry.section ?? "");
  const [items, setItems] = useState<ProgressItemInput[]>(
    entry.items.length > 0
      ? entry.items
      : [{ description: "", time_minutes: null, status: "done" }],
  );
  const [pending, startTransition] = useTransition();

  const setItem = (i: number, patch: Partial<ProgressItemInput>) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const addItem = () =>
    setItems((prev) => [
      ...prev,
      { description: "", time_minutes: null, status: "done" },
    ]);
  const removeItem = (i: number) =>
    setItems((prev) => prev.filter((_, idx) => idx !== i));

  const save = () => {
    startTransition(async () => {
      try {
        const payload = {
          entry_date: date,
          title,
          description,
          section: section || null,
          items,
        };
        if (isNew) {
          const { id } = await createEntry(payload);
          router.push(`/progress/${id}`);
        } else {
          await updateEntry(entry.id, payload);
          router.refresh();
        }
        onClose();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const remove = () => {
    if (!confirm("¿Borrar esta entrada? Se borran también sus comentarios y evaluación."))
      return;
    startTransition(async () => {
      try {
        await deleteEntry(entry.id);
        router.push("/progress");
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
        className="bg-card border border-border rounded-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-5 py-3 border-b border-border-soft flex items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
            {isNew ? "Nueva entrada de progreso" : "Editar entrada"}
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
            placeholder="Título corto del día — ej. 'Día 3 muestras tela'"
            maxLength={200}
            autoFocus={isNew}
            className="w-full bg-transparent border-0 outline-none text-xl font-semibold text-fg placeholder:text-fg-muted"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Fecha">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm focus:outline-none focus:border-border"
              />
            </Field>
            <Field label="Sección relacionada (opcional)">
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm focus:outline-none focus:border-border"
              >
                <option value="">— Ninguna —</option>
                {SECTIONS.filter(
                  (s) => s.slug !== "dashboard" && s.slug !== "progress",
                ).map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Contexto / explicación">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              placeholder="Si vienes de un proyecto multi-día, qué cambió hoy. Bloqueos, decisiones, próximos pasos…"
              className="w-full rounded-md bg-bg-soft border border-border-soft px-3 py-2 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border resize-none leading-relaxed"
            />
          </Field>

          <Field label="Tareas del día (con tiempo dedicado)">
            <ul className="space-y-1.5">
              {items.map((it, i) => {
                const Status = STATUS_META[it.status].icon;
                return (
                  <li key={i} className="flex items-center gap-2">
                    <select
                      value={it.status}
                      onChange={(e) =>
                        setItem(i, { status: e.target.value as Status })
                      }
                      className="h-9 rounded-md bg-bg-soft border border-border-soft px-2 text-xs focus:outline-none focus:border-border"
                    >
                      {(Object.keys(STATUS_META) as Status[]).map((s) => (
                        <option key={s} value={s}>
                          {STATUS_META[s].label}
                        </option>
                      ))}
                    </select>
                    <Status
                      className={cn(
                        "h-4 w-4 shrink-0",
                        STATUS_META[it.status].tone,
                      )}
                    />
                    <input
                      type="text"
                      value={it.description}
                      onChange={(e) =>
                        setItem(i, { description: e.target.value })
                      }
                      placeholder="Qué tarea concreta"
                      className="flex-1 h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border"
                    />
                    <input
                      type="number"
                      value={it.time_minutes ?? ""}
                      min={0}
                      max={1440}
                      onChange={(e) =>
                        setItem(i, {
                          time_minutes: e.target.value
                            ? Number(e.target.value)
                            : null,
                        })
                      }
                      placeholder="min"
                      className="w-20 h-9 rounded-md bg-bg-soft border border-border-soft px-2 text-sm tabular-nums focus:outline-none focus:border-border"
                    />
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(i)}
                        aria-label="Eliminar tarea"
                        className="p-1.5 rounded text-fg-muted hover:text-danger hover:bg-danger/10"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={addItem}
              className="mt-2 inline-flex items-center gap-1 text-xs text-fg-dim hover:text-fg"
            >
              <Plus className="h-3.5 w-3.5" />
              Añadir tarea
            </button>
          </Field>
        </div>

        <footer className="px-5 py-3 border-t border-border-soft flex items-center gap-2">
          {!isNew && (
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              aria-label="Borrar entrada"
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

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}
