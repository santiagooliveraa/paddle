"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TaskStatus } from "@/lib/task-types";

const PATH = "/roadmap";

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("No autenticado");
  return { supabase, user };
}

export async function createTask(input: {
  title: string;
  description: string | null;
  section: string | null;
  due_date: string | null;
  visibility?: "shared" | "owner";
}): Promise<{ id: string }> {
  const { supabase, user } = await requireUser();
  const title = input.title.trim().slice(0, 200);
  if (!title) throw new Error("La tarea necesita un título.");

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title,
      description: input.description?.trim() || null,
      section: input.section || null,
      due_date: input.due_date || null,
      status: "todo",
      visibility: input.visibility ?? "shared",
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath(PATH);
  return { id: data.id };
}

export async function updateTask(
  taskId: string,
  input: {
    title: string;
    description: string | null;
    section: string | null;
    due_date: string | null;
    visibility?: "shared" | "owner";
  },
) {
  const { supabase } = await requireUser();
  const title = input.title.trim().slice(0, 200);
  if (!title) throw new Error("La tarea necesita un título.");

  const { error } = await supabase
    .from("tasks")
    .update({
      title,
      description: input.description?.trim() || null,
      section: input.section || null,
      due_date: input.due_date || null,
      visibility: input.visibility ?? "shared",
    })
    .eq("id", taskId);

  if (error) throw new Error(error.message);
  revalidatePath(PATH);
}

export async function setTaskStatus(taskId: string, status: TaskStatus) {
  const { supabase } = await requireUser();
  const { error } = await supabase
    .from("tasks")
    .update({ status })
    .eq("id", taskId);
  if (error) throw new Error(error.message);
  revalidatePath(PATH);
}

export async function deleteTask(taskId: string) {
  const { supabase } = await requireUser();
  const { error } = await supabase.from("tasks").delete().eq("id", taskId);
  if (error) throw new Error(error.message);
  revalidatePath(PATH);
}
