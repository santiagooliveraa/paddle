"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const PATH = "/meetings";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");
  return { supabase, user };
}

function cleanList(raw: string[]): string[] {
  return raw
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 100);
}

export async function createMeeting(input: {
  title: string;
  meeting_date: string;
  attendees: string[];
  notes: string;
  action_items: string[];
  visibility?: "shared" | "owner";
}): Promise<{ id: string }> {
  const { supabase, user } = await requireUser();
  const title = input.title.trim().slice(0, 200) || "Sin título";
  const date = input.meeting_date || new Date().toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("meetings")
    .insert({
      user_id: user.id,
      title,
      meeting_date: date,
      attendees: cleanList(input.attendees),
      notes: input.notes,
      action_items: cleanList(input.action_items),
      visibility: input.visibility ?? "shared",
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath(PATH);
  return { id: data.id };
}

export async function updateMeeting(
  meetingId: string,
  input: {
    title: string;
    meeting_date: string;
    attendees: string[];
    notes: string;
    action_items: string[];
    visibility?: "shared" | "owner";
  },
) {
  const { supabase } = await requireUser();
  const title = input.title.trim().slice(0, 200) || "Sin título";

  const { error } = await supabase
    .from("meetings")
    .update({
      title,
      meeting_date: input.meeting_date,
      attendees: cleanList(input.attendees),
      notes: input.notes,
      action_items: cleanList(input.action_items),
      visibility: input.visibility ?? "shared",
    })
    .eq("id", meetingId);

  if (error) throw new Error(error.message);
  revalidatePath(PATH);
}

export async function deleteMeeting(meetingId: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("meetings").delete().eq("id", meetingId);
  if (error) throw new Error(error.message);
  revalidatePath(PATH);
}
