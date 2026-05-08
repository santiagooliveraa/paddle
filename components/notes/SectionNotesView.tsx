"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  StickyNote,
  X,
  Trash2,
  Loader2,
} from "lucide-react";
import { createNote, updateNote, deleteNote } from "@/lib/note-actions";
import type { SectionSlug } from "@/lib/sections";
import { timeAgo } from "@/lib/files";
import { cn } from "@/lib/utils";
import {
  VisibilityToggle,
  PrivateBadge,
  type Visibility,
} from "@/components/VisibilityToggle";

export type Note = {
  id: string;
  title: string;
  content: string;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
};

const NEW_NOTE_ID = "__new__";

export function SectionNotesView({
  section,
  notes,
  isOwner,
}: {
  section: SectionSlug;
  notes: Note[];
  isOwner: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const active =
    activeId === NEW_NOTE_ID
      ? ({
          id: NEW_NOTE_ID,
          title: "",
          content: "",
          visibility: "shared",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } satisfies Note)
      : notes.find((n) => n.id === activeId) ?? null;

  return (
    <section>
      <header className="flex items-center justify-between mb-3">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
          Notas {notes.length > 0 && <span className="ml-1">· {notes.length}</span>}
        </h2>
        <button
          type="button"
          onClick={() => setActiveId(NEW_NOTE_ID)}
          className="inline-flex items-center gap-1 rounded-full border border-border-soft bg-card hover:bg-card-hover hover:border-border px-2.5 h-7 text-xs text-fg-dim hover:text-fg transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Nueva nota
        </button>
      </header>

      {notes.length === 0 ? (
        <button
          type="button"
          onClick={() => setActiveId(NEW_NOTE_ID)}
          className="w-full rounded-xl border border-dashed border-border-soft bg-card/30 hover:bg-card/50 hover:border-border px-6 py-8 text-center text-fg-muted hover:text-fg-dim transition-colors text-sm"
        >
          <StickyNote className="h-5 w-5 mx-auto mb-2 opacity-60" />
          Aún no hay notas. Click para escribir la primera.
        </button>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {notes.map((n) => (
            <li key={n.id}>
              <NoteCard note={n} onClick={() => setActiveId(n.id)} />
            </li>
          ))}
        </ul>
      )}

      {active && (
        <NoteEditor
          section={section}
          note={active}
          isNew={active.id === NEW_NOTE_ID}
          isOwner={isOwner}
          onClose={() => setActiveId(null)}
        />
      )}
    </section>
  );
}

function NoteCard({ note, onClick }: { note: Note; onClick: () => void }) {
  const preview = note.content.trim().slice(0, 220);
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative w-full text-left rounded-xl border border-border-soft bg-card hover:bg-card-hover hover:border-border transition-colors px-4 py-3 h-full min-h-[120px] flex flex-col"
    >
      {note.visibility === "owner" && (
        <PrivateBadge className="absolute top-2 right-2" />
      )}
      <div className="text-sm font-medium text-fg truncate pr-7">{note.title}</div>
      <p className="mt-1.5 text-xs text-fg-dim line-clamp-4 flex-1 whitespace-pre-wrap">
        {preview || "Vacía"}
      </p>
      <div className="mt-2 font-mono text-[10px] text-fg-muted">
        {timeAgo(note.updated_at)}
      </div>
    </button>
  );
}

function NoteEditor({
  section,
  note,
  isNew,
  isOwner,
  onClose,
}: {
  section: SectionSlug;
  note: Note;
  isNew: boolean;
  isOwner: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [visibility, setVisibility] = useState<Visibility>(note.visibility);
  const [pending, startTransition] = useTransition();

  const dirty =
    title !== note.title ||
    content !== note.content ||
    visibility !== note.visibility;

  const save = () => {
    startTransition(async () => {
      try {
        if (isNew) {
          await createNote(section, title, content, visibility);
        } else {
          await updateNote(section, note.id, title, content, visibility);
        }
        router.refresh();
        onClose();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const remove = () => {
    if (!confirm("¿Borrar esta nota? Esto no se puede deshacer.")) return;
    startTransition(async () => {
      try {
        await deleteNote(section, note.id);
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
        className="bg-card border border-border rounded-xl w-full max-w-2xl max-h-full flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-5 py-3 border-b border-border-soft flex items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
            {isNew ? "Nueva nota" : `Editado ${timeAgo(note.updated_at)}`}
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

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título"
            maxLength={200}
            autoFocus={isNew}
            className="w-full bg-transparent border-0 outline-none text-xl font-semibold text-fg placeholder:text-fg-muted"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Escribe la nota… (puedes pegar varios párrafos)"
            rows={14}
            className="w-full rounded-md bg-transparent border-0 outline-none text-sm text-fg placeholder:text-fg-muted resize-none leading-relaxed"
          />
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
              aria-label="Borrar nota"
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
            disabled={(!isNew && !dirty) || pending || (isNew && !title.trim() && !content.trim())}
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
