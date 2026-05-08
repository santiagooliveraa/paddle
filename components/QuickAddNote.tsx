"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Loader2, StickyNote } from "lucide-react";
import { createNote } from "@/lib/note-actions";
import { SECTIONS, type SectionSlug } from "@/lib/sections";
import {
  VisibilityToggle,
  type Visibility,
} from "@/components/VisibilityToggle";
import { cn } from "@/lib/utils";

export function QuickAddNote({ isOwner }: { isOwner: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Nota rápida"
        title="Nota rápida"
        className="fixed bottom-6 right-6 z-30 h-12 w-12 rounded-full bg-accent text-bg shadow-lg hover:brightness-95 transition flex items-center justify-center"
      >
        <Plus className="h-5 w-5" />
      </button>
      {open && <QuickAddModal onClose={() => setOpen(false)} isOwner={isOwner} />}
    </>
  );
}

function QuickAddModal({
  onClose,
  isOwner,
}: {
  onClose: () => void;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [section, setSection] = useState<SectionSlug>("inspiration");
  const [visibility, setVisibility] = useState<Visibility>("shared");
  const [pending, startTransition] = useTransition();

  const save = () => {
    if (!title.trim() && !content.trim()) return;
    startTransition(async () => {
      try {
        await createNote(section, title || "Sin título", content, visibility);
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
        <header className="px-5 py-3 border-b border-border-soft flex items-center gap-2">
          <StickyNote className="h-3.5 w-3.5 text-fg-muted" />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
            Nota rápida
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
            placeholder="Título"
            maxLength={200}
            autoFocus
            className="w-full bg-transparent border-0 outline-none text-xl font-semibold text-fg placeholder:text-fg-muted"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Escribe la nota…"
            rows={8}
            className="w-full bg-transparent border-0 outline-none text-sm text-fg placeholder:text-fg-muted resize-none leading-relaxed"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
                Guardar en
              </label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value as SectionSlug)}
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm focus:outline-none focus:border-border"
              >
                {SECTIONS.filter(
                  (s) => s.slug !== "dashboard" && s.slug !== "progress",
                ).map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <VisibilityToggle
              value={visibility}
              onChange={setVisibility}
              canChange={isOwner}
            />
          </div>
        </div>

        <footer className="px-5 py-3 border-t border-border-soft flex items-center gap-2 justify-end">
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
            disabled={pending || (!title.trim() && !content.trim())}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-4 h-8 text-xs font-medium hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            {pending && <Loader2 className="h-3 w-3 animate-spin" />}
            Crear
          </button>
        </footer>
      </div>
    </div>
  );
}
