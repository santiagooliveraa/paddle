"use client";

import { useCallback, useRef, useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { buildStoragePath, fileKindFor, formatBytes } from "@/lib/files";
import {
  registerUploadedFiles,
  registerProgressEntryFiles,
} from "@/lib/file-actions";
import type { SectionSlug } from "@/lib/sections";
import { cn } from "@/lib/utils";

const BUCKET = "paddle";
const MAX_BYTES = 50 * 1024 * 1024; // 50MB per file

type UploadingItem = {
  id: string;
  name: string;
  size: number;
  progress: "uploading" | "done" | "error";
  error?: string;
};

export function UploadDropzone({
  section,
  progressEntryId,
  compact,
}: {
  section: SectionSlug;
  /** When set, uploads are attached to this progress entry instead of a section. */
  progressEntryId?: string;
  /** Smaller padded variant for embedded contexts (e.g. progress entry detail). */
  compact?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [items, setItems] = useState<UploadingItem[]>([]);
  const [busy, setBusy] = useState(false);

  const upload = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      setBusy(true);
      const queueIds = list.map((f) => crypto.randomUUID());
      setItems((prev) => [
        ...list.map((f, i) => ({
          id: queueIds[i],
          name: f.name,
          size: f.size,
          progress: "uploading" as const,
        })),
        ...prev,
      ]);

      const successRows: Array<{
        name: string;
        kind: ReturnType<typeof fileKindFor>;
        storage_path: string;
        size_bytes: number;
      }> = [];

      await Promise.all(
        list.map(async (file, idx) => {
          const id = queueIds[idx];
          if (file.size > MAX_BYTES) {
            setItems((prev) =>
              prev.map((it) =>
                it.id === id
                  ? { ...it, progress: "error", error: `Demasiado grande (max ${formatBytes(MAX_BYTES)})` }
                  : it,
              ),
            );
            return;
          }

          const path = buildStoragePath(section, user.id, file.name);
          const { error } = await supabase.storage
            .from(BUCKET)
            .upload(path, file, {
              cacheControl: "3600",
              upsert: false,
              contentType: file.type || undefined,
            });

          if (error) {
            setItems((prev) =>
              prev.map((it) =>
                it.id === id
                  ? { ...it, progress: "error", error: error.message }
                  : it,
              ),
            );
            return;
          }

          successRows.push({
            name: file.name,
            kind: fileKindFor(file),
            storage_path: path,
            size_bytes: file.size,
          });

          setItems((prev) =>
            prev.map((it) =>
              it.id === id ? { ...it, progress: "done" } : it,
            ),
          );
        }),
      );

      if (successRows.length > 0) {
        try {
          if (progressEntryId) {
            await registerProgressEntryFiles(progressEntryId, successRows);
          } else {
            await registerUploadedFiles(section, successRows);
          }
          router.refresh();
        } catch (e) {
          console.error("register files failed:", e);
        }
      }

      setBusy(false);
      // Auto-clear completed items after a short delay
      setTimeout(() => {
        setItems((prev) => prev.filter((it) => it.progress === "uploading"));
      }, 2500);
    },
    [section, router],
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files?.length) upload(e.dataTransfer.files);
      }}
      className={cn(
        "rounded-xl border border-dashed transition-colors",
        dragOver
          ? "border-accent bg-accent/5"
          : "border-border bg-card/30 hover:bg-card/50",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) upload(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className={cn(
          "w-full text-center cursor-pointer disabled:cursor-wait",
          compact ? "px-4 py-5" : "px-8 py-12",
        )}
      >
        <div
          className={cn(
            "mx-auto rounded-full bg-card border border-border-soft flex items-center justify-center",
            compact ? "h-8 w-8 mb-2" : "h-12 w-12 mb-4",
          )}
        >
          {busy ? (
            <Loader2
              className={cn(
                "text-fg-muted animate-spin",
                compact ? "h-3.5 w-3.5" : "h-5 w-5",
              )}
            />
          ) : (
            <Upload
              className={cn(
                "text-fg-muted",
                compact ? "h-3.5 w-3.5" : "h-5 w-5",
              )}
            />
          )}
        </div>
        <p
          className={cn(
            "font-medium text-fg",
            compact ? "text-xs" : "text-sm",
          )}
        >
          {busy
            ? "Subiendo…"
            : compact
              ? "Arrastra o haz click para adjuntar"
              : "Arrastra archivos aquí o haz click para subir"}
        </p>
        {!compact && (
          <p className="mt-1 text-xs text-fg-muted">
            Imágenes, vídeos, PDFs. Hasta {formatBytes(MAX_BYTES)} por archivo.
          </p>
        )}
      </button>

      {items.length > 0 && (
        <ul className="border-t border-border-soft px-3 py-2 space-y-1">
          {items.map((it) => (
            <li
              key={it.id}
              className="flex items-center gap-3 px-2 py-1.5 text-xs"
            >
              {it.progress === "uploading" && (
                <Loader2 className="h-3 w-3 shrink-0 text-fg-muted animate-spin" />
              )}
              {it.progress === "done" && (
                <span className="h-3 w-3 shrink-0 rounded-full bg-success" />
              )}
              {it.progress === "error" && (
                <span className="h-3 w-3 shrink-0 rounded-full bg-danger" />
              )}
              <span className="flex-1 truncate text-fg">{it.name}</span>
              <span className="font-mono text-fg-muted whitespace-nowrap">
                {it.progress === "error"
                  ? it.error
                  : formatBytes(it.size)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
