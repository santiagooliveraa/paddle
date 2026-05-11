"use client";

import { useMemo, useState, useTransition } from "react";
import {
  FileText,
  Film,
  File as FileIcon,
  X,
  Trash2,
  ExternalLink,
  Loader2,
  Search,
  Download,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { UploadDropzone } from "./UploadDropzone";
import { deleteFile, updateFile, getDownloadUrl } from "@/lib/file-actions";
import type { SectionSlug } from "@/lib/sections";
import { formatBytes, timeAgo } from "@/lib/files";
import { cn } from "@/lib/utils";
import {
  VisibilityToggle,
  PrivateBadge,
  type Visibility,
} from "@/components/VisibilityToggle";
import type { FileKind } from "@/types";

export type FileWithUrl = {
  id: string;
  name: string;
  kind: FileKind;
  storage_path: string;
  size_bytes: number;
  notes: string | null;
  tags: string[];
  visibility: Visibility;
  created_at: string;
  signedUrl: string | null;
};

export function SectionFilesView({
  section,
  files,
  isOwner,
}: {
  section: SectionSlug;
  files: FileWithUrl[];
  isOwner: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const active = files.find((f) => f.id === activeId) ?? null;

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const f of files) {
      for (const t of f.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [files]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (activeTag && !f.tags.includes(activeTag)) return false;
      if (!q) return true;
      const haystack = [
        f.name,
        f.notes ?? "",
        f.tags.join(" "),
        f.kind,
      ].join(" ").toLowerCase();
      return haystack.includes(q);
    });
  }, [files, search, activeTag]);

  return (
    <div className="space-y-6">
      <UploadDropzone section={section} />

      {files.length === 0 ? (
        <p className="text-sm text-fg-muted text-center py-12">
          Aún no hay archivos. Sube el primero arriba.
        </p>
      ) : (
        <>
          <FilterBar
            search={search}
            onSearch={setSearch}
            tags={tagCounts}
            activeTag={activeTag}
            onToggleTag={(t) => setActiveTag((cur) => (cur === t ? null : t))}
            totalShown={filtered.length}
            totalAll={files.length}
          />
          {filtered.length === 0 ? (
            <p className="text-sm text-fg-muted text-center py-12">
              Ningún archivo coincide con el filtro.
            </p>
          ) : (
            <FileGrid files={filtered} onSelect={(id) => setActiveId(id)} />
          )}
        </>
      )}

      {active && (
        <FileModal
          section={section}
          file={active}
          isOwner={isOwner}
          onClose={() => setActiveId(null)}
        />
      )}
    </div>
  );
}

function FilterBar({
  search,
  onSearch,
  tags,
  activeTag,
  onToggleTag,
  totalShown,
  totalAll,
}: {
  search: string;
  onSearch: (v: string) => void;
  tags: Array<[string, number]>;
  activeTag: string | null;
  onToggleTag: (tag: string) => void;
  totalShown: number;
  totalAll: number;
}) {
  const filtering = search.length > 0 || activeTag !== null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <label className="relative flex-1 max-w-md">
          <span className="sr-only">Buscar en sección</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Buscar por nombre, nota o tag…"
            className="w-full h-9 rounded-md bg-card border border-border-soft pl-9 pr-3 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border focus:bg-card-hover transition-colors"
          />
        </label>
        {filtering && (
          <span className="font-mono text-[11px] text-fg-muted whitespace-nowrap">
            {totalShown} de {totalAll}
          </span>
        )}
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map(([tag, count]) => {
            const isActive = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onToggleTag(tag)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 h-6 font-mono text-[11px] transition-colors border",
                  isActive
                    ? "bg-accent text-bg border-accent"
                    : "bg-card border-border-soft text-fg-dim hover:text-fg hover:border-border",
                )}
              >
                {tag}
                <span
                  className={cn(
                    "tabular-nums",
                    isActive ? "text-bg/70" : "text-fg-muted",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FileGrid({
  files,
  onSelect,
}: {
  files: FileWithUrl[];
  onSelect: (id: string) => void;
}) {
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {files.map((f) => (
        <li key={f.id}>
          <FileCard file={f} onClick={() => onSelect(f.id)} />
        </li>
      ))}
    </ul>
  );
}

function FileCard({
  file,
  onClick,
}: {
  file: FileWithUrl;
  onClick: () => void;
}) {
  const [downloading, setDownloading] = useState(false);

  const onDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setDownloading(true);
    try {
      const url = await getDownloadUrl(file.storage_path, file.name);
      window.location.href = url;
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="group relative w-full rounded-xl border border-border-soft bg-card hover:border-border hover:bg-card-hover transition-colors overflow-hidden text-left"
    >
      {file.visibility === "owner" && (
        <PrivateBadge className="absolute top-2 right-2 z-10" />
      )}
      <button
        type="button"
        onClick={onClick}
        className="block w-full text-left cursor-pointer"
      >
        <FileThumbnail file={file} />
        <div className="px-3 py-2.5">
          <div className="text-sm font-medium text-fg truncate">{file.name}</div>
          <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-fg-muted uppercase tracking-wider">
            <span>{file.kind}</span>
            <span>·</span>
            <span>{formatBytes(file.size_bytes)}</span>
            <span className="ml-auto normal-case">{timeAgo(file.created_at)}</span>
          </div>
          {file.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {file.tags.slice(0, 3).map((t) => (
                <span
                  key={t}
                  className="px-1.5 py-0.5 rounded bg-bg-soft border border-border-soft font-mono text-[10px] text-fg-dim"
                >
                  {t}
                </span>
              ))}
              {file.tags.length > 3 && (
                <span className="font-mono text-[10px] text-fg-muted">
                  +{file.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </button>
      <button
        type="button"
        onClick={onDownload}
        disabled={downloading}
        aria-label="Descargar archivo"
        title="Descargar"
        className={cn(
          "absolute bottom-2 right-2 p-1.5 rounded-md bg-bg/80 backdrop-blur text-fg-dim hover:text-fg transition-opacity",
          "opacity-0 group-hover:opacity-100 focus:opacity-100",
          downloading && "opacity-100",
        )}
      >
        {downloading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Download className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}

function FileThumbnail({ file }: { file: FileWithUrl }) {
  if (file.kind === "image" && file.signedUrl) {
    return (
      <div className="relative aspect-square bg-bg-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={file.signedUrl}
          alt={file.name}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }
  if (file.kind === "video" && file.signedUrl) {
    return (
      <div className="relative aspect-square bg-bg-soft flex items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <video
          src={file.signedUrl}
          className="absolute inset-0 h-full w-full object-cover"
          muted
          preload="metadata"
        />
        <Film className="relative h-8 w-8 text-fg/70" />
      </div>
    );
  }
  return (
    <div className="aspect-square bg-bg-soft flex items-center justify-center">
      <KindIcon kind={file.kind} className="h-10 w-10 text-fg-muted" />
    </div>
  );
}

function KindIcon({ kind, className }: { kind: FileKind; className?: string }) {
  if (kind === "pdf") return <FileText className={className} />;
  if (kind === "video") return <Film className={className} />;
  return <FileIcon className={className} />;
}

function FileModal({
  section,
  file,
  isOwner,
  onClose,
}: {
  section: SectionSlug;
  file: FileWithUrl;
  isOwner: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(file.name);
  const [notes, setNotes] = useState(file.notes ?? "");
  const [tagsRaw, setTagsRaw] = useState(file.tags.join(", "));
  const [visibility, setVisibility] = useState<Visibility>(file.visibility);
  const [pending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState(false);

  const trimmedName = name.trim();
  const dirty =
    trimmedName !== file.name ||
    notes !== (file.notes ?? "") ||
    tagsRaw !== file.tags.join(", ") ||
    visibility !== file.visibility;
  const canSave = dirty && trimmedName.length > 0;

  const save = () => {
    startTransition(async () => {
      try {
        await updateFile(
          section,
          file.id,
          trimmedName,
          notes,
          tagsRaw,
          visibility,
        );
        onClose();
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const download = () => {
    startTransition(async () => {
      try {
        const url = await getDownloadUrl(file.storage_path, trimmedName || file.name);
        window.location.href = url;
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const remove = () => {
    if (!confirm(`¿Borrar "${file.name}"? Esto no se puede deshacer.`)) return;
    setDeleting(true);
    startTransition(async () => {
      try {
        await deleteFile(section, file.id, file.storage_path);
        onClose();
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
        setDeleting(false);
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-bg/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-xl w-full max-w-5xl max-h-full flex flex-col md:flex-row overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Preview */}
        <div className="flex-1 min-h-[300px] md:min-h-0 bg-bg-soft flex items-center justify-center">
          <FilePreview file={file} />
        </div>

        {/* Sidebar */}
        <aside className="w-full md:w-80 border-t md:border-t-0 md:border-l border-border-soft flex flex-col">
          <header className="px-5 py-4 border-b border-border-soft flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <div className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                {file.kind} · {formatBytes(file.size_bytes)} ·{" "}
                {new Date(file.created_at).toLocaleDateString("es-ES")}
              </div>
            </div>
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
            <div>
              <label
                htmlFor="file-name"
                className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5"
              >
                Nombre
              </label>
              <input
                id="file-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={200}
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
                Notas
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={5}
                placeholder="Por qué guardaste esto, contexto, ideas…"
                className="w-full rounded-md bg-bg-soft border border-border-soft px-3 py-2 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border resize-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
                Tags (separados por coma)
              </label>
              <input
                type="text"
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="moodboard, miami, 2026"
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border"
              />
            </div>
            <VisibilityToggle
              value={visibility}
              onChange={setVisibility}
              canChange={isOwner}
            />
            {file.signedUrl && (
              <a
                href={file.signedUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-fg-dim hover:text-fg"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir original en pestaña nueva
              </a>
            )}
          </div>

          <footer className="px-5 py-3 border-t border-border-soft flex items-center gap-2">
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              aria-label="Borrar archivo"
              className={cn(
                "p-2 rounded-md text-fg-muted hover:text-danger hover:bg-danger/10 transition-colors disabled:opacity-50",
                deleting && "text-danger",
              )}
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={download}
              disabled={pending}
              aria-label="Descargar"
              title="Descargar"
              className="p-2 rounded-md text-fg-muted hover:text-fg hover:bg-card-hover transition-colors disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
            </button>
            <div className="flex-1" />
            <button
              type="button"
              onClick={save}
              disabled={!canSave || pending}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-4 h-8 text-xs font-medium hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {pending && !deleting && (
                <Loader2 className="h-3 w-3 animate-spin" />
              )}
              Guardar
            </button>
          </footer>
        </aside>
      </div>
    </div>
  );
}

function FilePreview({ file }: { file: FileWithUrl }) {
  if (!file.signedUrl) {
    return <p className="text-sm text-fg-muted">Sin previsualización</p>;
  }
  if (file.kind === "image") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={file.signedUrl}
        alt={file.name}
        className="max-h-full max-w-full object-contain"
      />
    );
  }
  if (file.kind === "video") {
    return (
      <video
        src={file.signedUrl}
        controls
        className="max-h-full max-w-full"
      />
    );
  }
  if (file.kind === "pdf") {
    return (
      <iframe
        src={file.signedUrl}
        title={file.name}
        className="h-full w-full min-h-[60vh] bg-white"
      />
    );
  }
  return (
    <div className="text-center p-8">
      <FileIcon className="mx-auto h-12 w-12 text-fg-muted mb-3" />
      <p className="text-sm text-fg-dim">Sin previsualización</p>
      <a
        href={file.signedUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-3 inline-flex items-center gap-1.5 text-xs text-fg-dim hover:text-fg"
      >
        <ExternalLink className="h-3.5 w-3.5" />
        Abrir original
      </a>
    </div>
  );
}
