"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Film,
  File as FileIcon,
  Trash2,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { UploadDropzone } from "@/components/files/UploadDropzone";
import { deleteProgressEntryFile } from "@/lib/file-actions";
import { formatBytes } from "@/lib/files";
import { cn } from "@/lib/utils";
import type { FileKind } from "@/types";

export type Attachment = {
  id: string;
  name: string;
  kind: FileKind;
  storage_path: string;
  size_bytes: number;
  signedUrl: string | null;
};

export function EntryAttachments({
  entryId,
  attachments,
}: {
  entryId: string;
  attachments: Attachment[];
}) {
  return (
    <section className="space-y-3">
      <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
        Archivos adjuntos
        {attachments.length > 0 && <span> · {attachments.length}</span>}
      </h2>

      <UploadDropzone section="progress" progressEntryId={entryId} compact />

      {attachments.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {attachments.map((a) => (
            <li key={a.id}>
              <AttachmentCard entryId={entryId} attachment={a} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AttachmentCard({
  entryId,
  attachment,
}: {
  entryId: string;
  attachment: Attachment;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const remove = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`¿Borrar "${attachment.name}"?`)) return;
    startTransition(async () => {
      try {
        await deleteProgressEntryFile(
          entryId,
          attachment.id,
          attachment.storage_path,
        );
        router.refresh();
      } catch (err) {
        alert((err as Error).message);
      }
    });
  };

  return (
    <div
      className={cn(
        "group relative rounded-xl border border-border-soft bg-card overflow-hidden",
        pending && "opacity-50",
      )}
    >
      <a
        href={attachment.signedUrl ?? "#"}
        target="_blank"
        rel="noreferrer"
        className="block"
      >
        <Thumb attachment={attachment} />
        <div className="px-3 py-2">
          <div className="text-xs font-medium text-fg truncate">
            {attachment.name}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-fg-muted uppercase tracking-wider">
            <span>{attachment.kind}</span>
            <span>·</span>
            <span>{formatBytes(attachment.size_bytes)}</span>
          </div>
        </div>
      </a>

      <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {attachment.signedUrl && (
          <a
            href={attachment.signedUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Abrir en pestaña nueva"
            className="p-1.5 rounded-md bg-bg/80 backdrop-blur text-fg-dim hover:text-fg"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <button
          type="button"
          onClick={remove}
          disabled={pending}
          aria-label="Borrar adjunto"
          className="p-1.5 rounded-md bg-bg/80 backdrop-blur text-fg-dim hover:text-danger disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}

function Thumb({ attachment }: { attachment: Attachment }) {
  if (attachment.kind === "image" && attachment.signedUrl) {
    return (
      <div className="relative aspect-square bg-bg-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={attachment.signedUrl}
          alt={attachment.name}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }
  if (attachment.kind === "video" && attachment.signedUrl) {
    return (
      <div className="relative aspect-square bg-bg-soft flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <video
          src={attachment.signedUrl}
          className="absolute inset-0 h-full w-full object-cover"
          muted
          preload="metadata"
        />
        <Film className="relative h-7 w-7 text-fg/70" />
      </div>
    );
  }
  return (
    <div className="aspect-square bg-bg-soft flex items-center justify-center">
      {attachment.kind === "pdf" ? (
        <FileText className="h-8 w-8 text-fg-muted" />
      ) : (
        <FileIcon className="h-8 w-8 text-fg-muted" />
      )}
    </div>
  );
}
