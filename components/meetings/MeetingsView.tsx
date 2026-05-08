"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Users,
  Calendar,
  CheckSquare,
  X,
  Trash2,
  Loader2,
} from "lucide-react";
import {
  createMeeting,
  updateMeeting,
  deleteMeeting,
} from "@/lib/meeting-actions";
import { formatShortDateEs } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  VisibilityToggle,
  PrivateBadge,
  type Visibility,
} from "@/components/VisibilityToggle";

export type Meeting = {
  id: string;
  title: string;
  meeting_date: string; // YYYY-MM-DD
  attendees: string[];
  notes: string;
  action_items: string[];
  visibility: Visibility;
  created_at: string;
};

const NEW_ID = "__new__";

export function MeetingsView({
  meetings,
  isOwner,
}: {
  meetings: Meeting[];
  isOwner: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const blank: Meeting = {
    id: NEW_ID,
    title: "",
    meeting_date: today,
    attendees: [],
    notes: "",
    action_items: [],
    visibility: "shared",
    created_at: new Date().toISOString(),
  };
  const active =
    activeId === NEW_ID ? blank : meetings.find((m) => m.id === activeId) ?? null;

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
          Reuniones {meetings.length > 0 && <span>· {meetings.length}</span>}
        </h2>
        <button
          type="button"
          onClick={() => setActiveId(NEW_ID)}
          className="inline-flex items-center gap-1 rounded-full border border-border-soft bg-card hover:bg-card-hover hover:border-border px-2.5 h-7 text-xs text-fg-dim hover:text-fg transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Nueva reunión
        </button>
      </header>

      {meetings.length === 0 ? (
        <button
          type="button"
          onClick={() => setActiveId(NEW_ID)}
          className="w-full rounded-xl border border-dashed border-border-soft bg-card/30 hover:bg-card/50 hover:border-border px-6 py-12 text-center text-fg-muted hover:text-fg-dim transition-colors text-sm"
        >
          <Calendar className="h-5 w-5 mx-auto mb-2 opacity-60" />
          Aún no hay reuniones. Click para registrar la primera.
        </button>
      ) : (
        <ul className="rounded-xl border border-border-soft bg-card divide-y divide-border-soft">
          {meetings.map((m) => (
            <li key={m.id}>
              <MeetingRow meeting={m} onClick={() => setActiveId(m.id)} />
            </li>
          ))}
        </ul>
      )}

      {active && (
        <MeetingEditor
          meeting={active}
          isNew={active.id === NEW_ID}
          isOwner={isOwner}
          onClose={() => setActiveId(null)}
        />
      )}
    </section>
  );
}

function MeetingRow({
  meeting,
  onClick,
}: {
  meeting: Meeting;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left px-5 py-4 hover:bg-card-hover transition-colors flex items-center gap-4"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-fg truncate">{meeting.title}</span>
          {meeting.visibility === "owner" && <PrivateBadge />}
        </div>
        <div className="mt-1 flex items-center gap-3 font-mono text-[11px] text-fg-muted">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {formatShortDateEs(meeting.meeting_date)}
          </span>
          {meeting.attendees.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" />
              {meeting.attendees.length}{" "}
              {meeting.attendees.length === 1 ? "asistente" : "asistentes"}
            </span>
          )}
          {meeting.action_items.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="h-3 w-3" />
              {meeting.action_items.length} action{" "}
              {meeting.action_items.length === 1 ? "item" : "items"}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function MeetingEditor({
  meeting,
  isNew,
  isOwner,
  onClose,
}: {
  meeting: Meeting;
  isNew: boolean;
  isOwner: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(meeting.title);
  const [date, setDate] = useState(meeting.meeting_date);
  const [attendeesRaw, setAttendeesRaw] = useState(meeting.attendees.join(", "));
  const [notes, setNotes] = useState(meeting.notes);
  const [actionItems, setActionItems] = useState<string[]>(
    meeting.action_items.length > 0 ? meeting.action_items : [""],
  );
  const [visibility, setVisibility] = useState<Visibility>(meeting.visibility);
  const [pending, startTransition] = useTransition();

  const attendees = attendeesRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const cleanedActions = actionItems.map((s) => s.trim()).filter(Boolean);

  const save = () => {
    startTransition(async () => {
      try {
        const payload = {
          title,
          meeting_date: date,
          attendees,
          notes,
          action_items: cleanedActions,
          visibility,
        };
        if (isNew) await createMeeting(payload);
        else await updateMeeting(meeting.id, payload);
        router.refresh();
        onClose();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const remove = () => {
    if (!confirm("¿Borrar esta reunión? Esto no se puede deshacer.")) return;
    startTransition(async () => {
      try {
        await deleteMeeting(meeting.id);
        router.refresh();
        onClose();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const setAction = (i: number, v: string) =>
    setActionItems((prev) => prev.map((a, idx) => (idx === i ? v : a)));
  const addAction = () => setActionItems((prev) => [...prev, ""]);
  const removeAction = (i: number) =>
    setActionItems((prev) => prev.filter((_, idx) => idx !== i));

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
            {isNew ? "Nueva reunión" : "Editar reunión"}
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
            placeholder="Título de la reunión"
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
            <Field label="Asistentes (separados por coma)">
              <input
                type="text"
                value={attendeesRaw}
                onChange={(e) => setAttendeesRaw(e.target.value)}
                placeholder="Santi, Gio, abogado"
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border"
              />
            </Field>
          </div>

          <Field label="Notas">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={6}
              placeholder="Qué se discutió, decisiones, contexto…"
              className="w-full rounded-md bg-bg-soft border border-border-soft px-3 py-2 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border resize-none"
            />
          </Field>

          <Field label="Action items">
            <ul className="space-y-1.5">
              {actionItems.map((item, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-fg-muted w-5 text-right">
                    {i + 1}.
                  </span>
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => setAction(i, e.target.value)}
                    placeholder="Acción concreta + responsable"
                    className="flex-1 h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border"
                  />
                  {actionItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeAction(i)}
                      aria-label="Eliminar action item"
                      className="p-1.5 rounded text-fg-muted hover:text-danger hover:bg-danger/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={addAction}
              className="mt-2 inline-flex items-center gap-1 text-xs text-fg-dim hover:text-fg"
            >
              <Plus className="h-3.5 w-3.5" />
              Añadir action item
            </button>
          </Field>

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
              aria-label="Borrar reunión"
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
            disabled={pending || (isNew && !title.trim())}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-4 h-8 text-xs font-medium hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed",
            )}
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
