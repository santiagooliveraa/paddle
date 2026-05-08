import type { FileKind } from "@/types";

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|heic|heif|bmp)$/i;
const VIDEO_EXT = /\.(mp4|mov|webm|m4v|avi|mkv)$/i;
const DOC_EXT = /\.(docx?|pages|odt|rtf|txt|md|xlsx?|csv|pptx?|key)$/i;

export function fileKindFor(file: File | { name: string; type: string }): FileKind {
  const type = file.type ?? "";
  const name = file.name ?? "";

  if (type.startsWith("image/") || IMAGE_EXT.test(name)) return "image";
  if (type.startsWith("video/") || VIDEO_EXT.test(name)) return "video";
  if (type === "application/pdf" || /\.pdf$/i.test(name)) return "pdf";
  if (DOC_EXT.test(name) || type.startsWith("application/")) return "document";
  return "other";
}

const UNITS = ["B", "KB", "MB", "GB"] as const;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < UNITS.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n >= 100 || i === 0 ? 0 : 1)} ${UNITS[i]}`;
}

export function buildStoragePath(
  section: string,
  userId: string,
  fileName: string,
): string {
  const ext = fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".")) : "";
  const safeName = fileName
    .slice(0, fileName.length - ext.length)
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .slice(0, 60);
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${section}/${userId}/${stamp}-${rand}-${safeName}${ext.toLowerCase()}`;
}

export function timeAgo(iso: string, now = new Date()): string {
  const then = new Date(iso);
  const sec = Math.max(1, Math.floor((now.getTime() - then.getTime()) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const d = Math.floor(hr / 24);
  if (d < 7) return `${d}d`;
  const w = Math.floor(d / 7);
  if (w < 5) return `${w}w`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo`;
  return `${Math.floor(d / 365)}y`;
}
