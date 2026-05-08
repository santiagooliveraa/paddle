"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";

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

export async function createNote(
  section: SectionSlug,
  title: string,
  content: string,
  visibility: "shared" | "owner" = "shared",
): Promise<{ id: string }> {
  const { supabase, user } = await requireUser();
  const trimmed = title.trim().slice(0, 200) || "Sin título";
  const { data, error } = await supabase
    .from("notes")
    .insert({
      section,
      user_id: user.id,
      title: trimmed,
      content,
      visibility,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath(pathFor(section));
  return { id: data.id };
}

export async function updateNote(
  section: SectionSlug,
  noteId: string,
  title: string,
  content: string,
  visibility: "shared" | "owner" = "shared",
) {
  const { supabase } = await requireUser();
  const trimmed = title.trim().slice(0, 200) || "Sin título";
  const { error } = await supabase
    .from("notes")
    .update({
      title: trimmed,
      content,
      visibility,
      updated_at: new Date().toISOString(),
    })
    .eq("id", noteId);

  if (error) throw new Error(error.message);
  revalidatePath(pathFor(section));
}

export async function deleteNote(section: SectionSlug, noteId: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("notes").delete().eq("id", noteId);
  if (error) throw new Error(error.message);
  revalidatePath(pathFor(section));
}
