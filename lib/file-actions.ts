"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";

const BUCKET = "paddle";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");
  return { supabase, user };
}

function pathFor(section: SectionSlug): string {
  return SECTION_BY_SLUG[section].href;
}

/**
 * Update name, notes, tags, and visibility on a file. Tags arrive as comma-separated string.
 * Renaming only updates the displayed name; the underlying storage path stays
 * stable so existing signed URLs don't break.
 */
export async function updateFile(
  section: SectionSlug,
  fileId: string,
  name: string,
  notes: string,
  tagsRaw: string,
  visibility: "shared" | "owner" = "shared",
) {
  const { supabase } = await requireUser();
  const trimmedName = name.trim().slice(0, 200);
  if (!trimmedName) throw new Error("El nombre no puede estar vacío.");

  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 30);

  const { error } = await supabase
    .from("files")
    .update({
      name: trimmedName,
      notes: notes || null,
      tags,
      visibility,
    })
    .eq("id", fileId);

  if (error) throw new Error(error.message);
  revalidatePath(pathFor(section));
}

/**
 * Delete a file: removes from storage AND from the files table.
 */
export async function deleteFile(
  section: SectionSlug,
  fileId: string,
  storagePath: string,
) {
  const { supabase } = await requireUser();

  const { error: storageErr } = await supabase.storage
    .from(BUCKET)
    .remove([storagePath]);
  if (storageErr) throw new Error(storageErr.message);

  const { error: dbErr } = await supabase.from("files").delete().eq("id", fileId);
  if (dbErr) throw new Error(dbErr.message);

  revalidatePath(pathFor(section));
}

/**
 * Insert metadata rows after the client uploaded the actual files to Storage.
 */
export async function registerUploadedFiles(
  section: SectionSlug,
  rows: Array<{
    name: string;
    kind: "image" | "video" | "pdf" | "document" | "other";
    storage_path: string;
    size_bytes: number;
  }>,
) {
  if (rows.length === 0) return;
  const { supabase, user } = await requireUser();
  const payload = rows.map((r) => ({ ...r, section, user_id: user.id }));
  const { error } = await supabase.from("files").insert(payload);
  if (error) throw new Error(error.message);
  revalidatePath(pathFor(section));
}

/**
 * Insert metadata rows for files attached to a daily progress entry.
 * Stored with section='progress' so they don't leak into other section views.
 */
export async function registerProgressEntryFiles(
  entryId: string,
  rows: Array<{
    name: string;
    kind: "image" | "video" | "pdf" | "document" | "other";
    storage_path: string;
    size_bytes: number;
  }>,
) {
  if (rows.length === 0) return;
  const { supabase, user } = await requireUser();
  const payload = rows.map((r) => ({
    ...r,
    section: "progress" as const,
    user_id: user.id,
    progress_entry_id: entryId,
  }));
  const { error } = await supabase.from("files").insert(payload);
  if (error) throw new Error(error.message);
  revalidatePath(`/progress/${entryId}`);
  revalidatePath("/progress");
}

/**
 * Delete a file attached to a progress entry (revalidates entry detail).
 */
/**
 * Generate a short-lived signed URL with Content-Disposition: attachment so
 * clicking it downloads instead of opening inline. The display name preserves
 * the user-edited file name (storage paths are sanitized internal IDs).
 */
export async function getDownloadUrl(
  storagePath: string,
  displayName: string,
): Promise<string> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(storagePath, 60, { download: displayName });
  if (error || !data) throw new Error(error?.message ?? "No se pudo firmar la descarga");
  return data.signedUrl;
}

export async function deleteProgressEntryFile(
  entryId: string,
  fileId: string,
  storagePath: string,
) {
  const { supabase } = await requireUser();
  const { error: storageErr } = await supabase.storage
    .from(BUCKET)
    .remove([storagePath]);
  if (storageErr) throw new Error(storageErr.message);
  const { error: dbErr } = await supabase.from("files").delete().eq("id", fileId);
  if (dbErr) throw new Error(dbErr.message);
  revalidatePath(`/progress/${entryId}`);
}
