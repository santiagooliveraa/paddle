"use client";

import { useCallback, useRef, useState } from "react";
import { Upload, Loader2, Check, X } from "lucide-react";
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

type UploadStatus = "uploading" | "done" | "error";

type UploadingItem = {
  id: string;
  name: string;
  size: number;
  loaded: number;
  startedAt: number;
  status: UploadStatus;
  error?: string;
};

/**
 * Upload directly to Supabase Storage via XHR so we get real progress events.
 * The official JS client uses fetch which doesn't expose upload progress yet.
 */
async function uploadWithProgress({
  url,
  accessToken,
  apiKey,
  file,
  contentType,
  onProgress,
}: {
  url: string;
  accessToken: string;
  apiKey: string;
  file: File;
  contentType: string;
  onProgress: (loaded: number) => void;
}): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    xhr.setRequestHeader("apikey", apiKey);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("Cache-Control", "max-age=3600");

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable) onProgress(e.loaded);
    });
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ ok: true });
      } else {
        let msg = `HTTP ${xhr.status}`;
        try {
          const body = JSON.parse(xhr.responseText);
          msg = body.message || body.error || msg;
        } catch {}
        resolve({ ok: false, error: msg });
      }
    });
    xhr.addEventListener("error", () =>
      resolve({ ok: false, error: "Error de red" }),
    );
    xhr.addEventListener("abort", () =>
      resolve({ ok: false, error: "Cancelado" }),
    );
    xhr.send(file);
  });
}

export function UploadDropzone({
  section,
  progressEntryId,
  compact,
}: {
  section: SectionSlug;
  progressEntryId?: string;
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
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      setBusy(true);
      const now = Date.now();
      const queueIds = list.map(() => crypto.randomUUID());
      setItems((prev) => [
        ...list.map((f, i) => ({
          id: queueIds[i],
          name: f.name,
          size: f.size,
          loaded: 0,
          startedAt: now,
          status: "uploading" as UploadStatus,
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
                  ? {
                      ...it,
                      status: "error",
                      error: `Demasiado grande (max ${formatBytes(MAX_BYTES)})`,
                    }
                  : it,
              ),
            );
            return;
          }

          const path = buildStoragePath(section, session.user.id, file.name);
          const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`;
          const result = await uploadWithProgress({
            url,
            accessToken: session.access_token,
            apiKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            file,
            contentType: file.type || "application/octet-stream",
            onProgress: (loaded) => {
              setItems((prev) =>
                prev.map((it) => (it.id === id ? { ...it, loaded } : it)),
              );
            },
          });

          if (!result.ok) {
            setItems((prev) =>
              prev.map((it) =>
                it.id === id ? { ...it, status: "error", error: result.error } : it,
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
              it.id === id
                ? { ...it, status: "done", loaded: file.size }
                : it,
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
      setTimeout(() => {
        setItems((prev) => prev.filter((it) => it.status === "uploading"));
      }, 2500);
    },
    [section, progressEntryId, router],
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
        <ul className="border-t border-border-soft px-3 py-2 space-y-2">
          {items.map((it) => (
            <UploadRow key={it.id} item={it} />
          ))}
        </ul>
      )}
    </div>
  );
}

function UploadRow({ item }: { item: UploadingItem }) {
  const pct =
    item.size > 0 ? Math.min(100, Math.round((item.loaded / item.size) * 100)) : 0;
  const elapsedSec = Math.max(0.001, (Date.now() - item.startedAt) / 1000);
  const speed = item.loaded / elapsedSec; // bytes/sec
  const remaining = item.size - item.loaded;
  const etaSec = speed > 0 ? remaining / speed : 0;

  return (
    <li className="px-2 py-1 text-xs">
      <div className="flex items-center gap-2 mb-1">
        {item.status === "uploading" && (
          <Loader2 className="h-3 w-3 shrink-0 text-fg-muted animate-spin" />
        )}
        {item.status === "done" && (
          <Check className="h-3 w-3 shrink-0 text-success" />
        )}
        {item.status === "error" && (
          <X className="h-3 w-3 shrink-0 text-danger" />
        )}
        <span className="flex-1 truncate text-fg">{item.name}</span>
        <span className="font-mono text-fg-muted whitespace-nowrap">
          {item.status === "error"
            ? item.error
            : item.status === "done"
              ? formatBytes(item.size)
              : `${formatBytes(item.loaded)} / ${formatBytes(item.size)}`}
        </span>
      </div>
      {item.status === "uploading" && (
        <>
          <div className="h-1 w-full rounded-full bg-bg-soft overflow-hidden">
            <div
              className="h-full bg-accent transition-all duration-150"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-fg-muted">
            <span className="tabular-nums">{pct}%</span>
            {speed > 0 && (
              <>
                <span>·</span>
                <span>{formatBytes(speed)}/s</span>
              </>
            )}
            {etaSec > 0 && etaSec < 9999 && pct < 100 && (
              <>
                <span>·</span>
                <span>{formatEta(etaSec)} restantes</span>
              </>
            )}
          </div>
        </>
      )}
    </li>
  );
}

function formatEta(sec: number): string {
  if (sec < 60) return `${Math.ceil(sec)}s`;
  const m = Math.floor(sec / 60);
  const s = Math.ceil(sec % 60);
  return s === 0 ? `${m}m` : `${m}m ${s}s`;
}
