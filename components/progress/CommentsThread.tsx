"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { addComment, deleteComment } from "@/lib/progress-actions";
import { timeAgo } from "@/lib/files";

export type Comment = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
};

export function CommentsThread({
  entryId,
  comments,
  authors,
  currentUserId,
}: {
  entryId: string;
  comments: Comment[];
  authors: Record<string, { email: string; isOwner: boolean }>;
  currentUserId: string;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();

  const submit = () => {
    const content = draft.trim();
    if (!content) return;
    startTransition(async () => {
      try {
        await addComment(entryId, content);
        setDraft("");
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const remove = (commentId: string) => {
    if (!confirm("¿Borrar este comentario?")) return;
    startTransition(async () => {
      try {
        await deleteComment(commentId, entryId);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <section className="space-y-4">
      <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
        Comentarios {comments.length > 0 && <span>· {comments.length}</span>}
      </h2>

      {comments.length > 0 && (
        <ul className="space-y-3">
          {comments.map((c) => {
            const author = authors[c.user_id];
            const handle = (author?.email ?? "?").split("@")[0];
            const initial = handle.charAt(0).toUpperCase();
            const canDelete = c.user_id === currentUserId;
            return (
              <li
                key={c.id}
                className="flex items-start gap-3 rounded-xl border border-border-soft bg-card px-4 py-3"
              >
                <div className="h-8 w-8 shrink-0 rounded-full bg-bg-soft border border-border-soft flex items-center justify-center text-xs font-mono text-fg-dim uppercase">
                  {initial}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10px] text-fg-muted">
                    <span className="text-fg-dim">{handle}</span>
                    {author?.isOwner && (
                      <span className="px-1.5 rounded bg-accent/20 text-accent text-[9px]">
                        OWNER
                      </span>
                    )}
                    <span>·</span>
                    <span>{timeAgo(c.created_at)}</span>
                  </div>
                  <p className="mt-1 text-sm text-fg whitespace-pre-wrap break-words">
                    {c.content}
                  </p>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => remove(c.id)}
                    aria-label="Borrar comentario"
                    disabled={pending}
                    className="p-1.5 rounded text-fg-muted hover:text-danger hover:bg-danger/10 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="rounded-xl border border-border-soft bg-card p-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
          }}
          rows={3}
          placeholder="Escribe un comentario… (⌘/Ctrl+Enter para enviar)"
          className="w-full bg-transparent border-0 outline-none text-sm placeholder:text-fg-muted resize-none"
        />
        <div className="flex justify-end mt-1">
          <button
            type="button"
            onClick={submit}
            disabled={pending || !draft.trim()}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-3 h-7 text-xs font-medium hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pending && <Loader2 className="h-3 w-3 animate-spin" />}
            Comentar
          </button>
        </div>
      </div>
    </section>
  );
}
