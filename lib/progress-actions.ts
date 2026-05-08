"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

const LIST_PATH = "/progress";
const detailPath = (id: string) => `/progress/${id}`;

export type ProgressItemInput = {
  description: string;
  time_minutes: number | null;
  status: "done" | "partial" | "blocked" | "skipped";
};

async function requireAuth() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");
  return { supabase, user };
}

function cleanItems(items: ProgressItemInput[]): ProgressItemInput[] {
  return items
    .map((it) => ({
      description: it.description.trim().slice(0, 400),
      time_minutes:
        it.time_minutes !== null && it.time_minutes >= 0
          ? Math.round(it.time_minutes)
          : null,
      status: it.status,
    }))
    .filter((it) => it.description.length > 0)
    .slice(0, 50);
}

// ── Entries ──────────────────────────────────────────────────────────────────

export async function createEntry(input: {
  entry_date: string;
  title: string;
  description: string;
  section: string | null;
  items: ProgressItemInput[];
}): Promise<{ id: string }> {
  const { supabase, user } = await requireAuth();
  const title = input.title.trim().slice(0, 200);
  if (!title) throw new Error("La entrada necesita un título.");

  const { data, error } = await supabase
    .from("progress_entries")
    .insert({
      user_id: user.id,
      entry_date: input.entry_date,
      title,
      description: input.description,
      section: input.section,
      items: cleanItems(input.items),
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath(LIST_PATH);
  return { id: data.id };
}

export async function updateEntry(
  entryId: string,
  input: {
    entry_date: string;
    title: string;
    description: string;
    section: string | null;
    items: ProgressItemInput[];
  },
) {
  const { supabase } = await requireAuth();
  const title = input.title.trim().slice(0, 200);
  if (!title) throw new Error("La entrada necesita un título.");

  const { error } = await supabase
    .from("progress_entries")
    .update({
      entry_date: input.entry_date,
      title,
      description: input.description,
      section: input.section,
      items: cleanItems(input.items),
    })
    .eq("id", entryId);

  if (error) throw new Error(error.message);
  revalidatePath(LIST_PATH);
  revalidatePath(detailPath(entryId));
}

export async function deleteEntry(entryId: string) {
  const { supabase } = await requireAuth();
  const { error } = await supabase
    .from("progress_entries")
    .delete()
    .eq("id", entryId);
  if (error) throw new Error(error.message);
  revalidatePath(LIST_PATH);
}

// ── Comments ─────────────────────────────────────────────────────────────────

export async function addComment(entryId: string, content: string) {
  const { supabase, user } = await requireAuth();
  const trimmed = content.trim();
  if (!trimmed) throw new Error("Comentario vacío.");
  const { error } = await supabase
    .from("progress_comments")
    .insert({ entry_id: entryId, user_id: user.id, content: trimmed });
  if (error) throw new Error(error.message);
  revalidatePath(detailPath(entryId));
}

export async function deleteComment(commentId: string, entryId: string) {
  const { supabase } = await requireAuth();
  const { error } = await supabase
    .from("progress_comments")
    .delete()
    .eq("id", commentId);
  if (error) throw new Error(error.message);
  revalidatePath(detailPath(entryId));
}

// ── Evaluations (owner only) ─────────────────────────────────────────────────

export async function upsertEvaluation(
  entryId: string,
  rating: number | null,
  privateNote: string,
) {
  const me = await getCurrentUser();
  if (!me.isOwner) throw new Error("Solo el owner puede evaluar.");
  const { supabase } = await requireAuth();
  const { error } = await supabase
    .from("progress_evaluations")
    .upsert(
      {
        entry_id: entryId,
        rating,
        private_note: privateNote,
      },
      { onConflict: "entry_id" },
    );
  if (error) throw new Error(error.message);
  revalidatePath(detailPath(entryId));
}
