"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Loader2, Lock } from "lucide-react";
import { upsertEvaluation } from "@/lib/progress-actions";
import { cn } from "@/lib/utils";

export type Evaluation = {
  rating: number | null;
  private_note: string;
  updated_at: string | null;
};

export function EvaluationPanel({
  entryId,
  initial,
}: {
  entryId: string;
  initial: Evaluation | null;
}) {
  const router = useRouter();
  const [rating, setRating] = useState<number | null>(initial?.rating ?? null);
  const [note, setNote] = useState(initial?.private_note ?? "");
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  const dirty =
    rating !== (initial?.rating ?? null) ||
    note !== (initial?.private_note ?? "");

  const save = () => {
    startTransition(async () => {
      try {
        await upsertEvaluation(entryId, rating, note);
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <section className="rounded-xl border border-accent/30 bg-accent/5 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Lock className="h-3.5 w-3.5 text-accent" />
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
          Tu evaluación · solo tú la ves
        </h2>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
            Calificación
          </label>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => {
              const filled = rating !== null && n <= rating;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(rating === n ? null : n)}
                  aria-label={`${n} de 5`}
                  className="p-1 rounded hover:bg-card-hover transition-colors"
                >
                  <Star
                    className={cn(
                      "h-5 w-5 transition-colors",
                      filled
                        ? "fill-accent text-accent"
                        : "text-fg-muted hover:text-fg-dim",
                    )}
                  />
                </button>
              );
            })}
            {rating !== null && (
              <button
                type="button"
                onClick={() => setRating(null)}
                className="ml-2 text-[10px] font-mono text-fg-muted hover:text-fg-dim"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
            Nota privada
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            placeholder="Tu juicio honesto: ¿está rindiendo a nivel premium? ¿qué redirigir?"
            className="w-full rounded-md bg-bg-soft border border-border-soft px-3 py-2 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border resize-none"
          />
        </div>

        <div className="flex items-center justify-between">
          <span
            className={cn(
              "font-mono text-[10px] transition-opacity",
              saved ? "text-success opacity-100" : "opacity-0",
            )}
          >
            ✓ guardado
          </span>
          <button
            type="button"
            onClick={save}
            disabled={pending || !dirty}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-4 h-8 text-xs font-medium hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pending && <Loader2 className="h-3 w-3 animate-spin" />}
            Guardar evaluación
          </button>
        </div>
      </div>
    </section>
  );
}
