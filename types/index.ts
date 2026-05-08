import type { SectionSlug } from "@/lib/sections";

export type FileKind = "image" | "video" | "pdf" | "document" | "other";

export type AssetFile = {
  id: string;
  section: SectionSlug;
  name: string;
  kind: FileKind;
  url: string;
  thumbnailUrl: string | null;
  sizeBytes: number;
  notes: string | null;
  tags: string[];
  createdAt: string;
};

export type Note = {
  id: string;
  section: SectionSlug;
  title: string;
  content: string;
  createdAt: string;
};

export type Meeting = {
  id: string;
  title: string;
  date: string;
  attendees: string[];
  notes: string;
  actionItems: string[];
  createdAt: string;
};

export type Task = {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  status: "todo" | "in_progress" | "done";
  section: SectionSlug | null;
  createdAt: string;
};
