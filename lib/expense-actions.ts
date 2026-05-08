"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";

const PATH = "/expenses";
const BUCKET = "paddle";

export type Currency = "USD" | "EUR" | "ARS" | "MXN";

export type ExpenseInput = {
  entry_date: string;
  concept: string;
  amount_cents: number;
  currency: Currency;
  notes: string;
};

async function requireOwner() {
  const me = await getCurrentUser();
  if (!me.isOwner) throw new Error("Solo el owner puede manejar gastos.");
  const supabase = await createClient();
  return { supabase, user: me };
}

export async function createExpense(
  input: ExpenseInput,
): Promise<{ id: string }> {
  const { supabase, user } = await requireOwner();
  const concept = input.concept.trim().slice(0, 200);
  if (!concept) throw new Error("El concepto no puede estar vacío.");
  if (!Number.isFinite(input.amount_cents) || input.amount_cents < 0) {
    throw new Error("El monto debe ser positivo.");
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      user_id: user.id,
      entry_date: input.entry_date,
      concept,
      amount_cents: Math.round(input.amount_cents),
      currency: input.currency,
      notes: input.notes,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath(PATH);
  return { id: data.id };
}

export async function updateExpense(expenseId: string, input: ExpenseInput) {
  const { supabase } = await requireOwner();
  const concept = input.concept.trim().slice(0, 200);
  if (!concept) throw new Error("El concepto no puede estar vacío.");

  const { error } = await supabase
    .from("expenses")
    .update({
      entry_date: input.entry_date,
      concept,
      amount_cents: Math.round(input.amount_cents),
      currency: input.currency,
      notes: input.notes,
    })
    .eq("id", expenseId);

  if (error) throw new Error(error.message);
  revalidatePath(PATH);
}

export async function deleteExpense(expenseId: string) {
  const { supabase } = await requireOwner();
  const { error } = await supabase
    .from("expenses")
    .delete()
    .eq("id", expenseId);
  if (error) throw new Error(error.message);
  revalidatePath(PATH);
}

/**
 * Attach files (invoices) to an expense after they've been uploaded to Storage.
 * Marks them as visibility='owner' so members never see them via shared queries.
 */
export async function registerExpenseFiles(
  expenseId: string,
  rows: Array<{
    name: string;
    kind: "image" | "video" | "pdf" | "document" | "other";
    storage_path: string;
    size_bytes: number;
  }>,
) {
  if (rows.length === 0) return;
  const { supabase, user } = await requireOwner();
  const payload = rows.map((r) => ({
    ...r,
    section: "expenses" as const,
    user_id: user.id,
    expense_id: expenseId,
    visibility: "owner" as const,
  }));
  const { error } = await supabase.from("files").insert(payload);
  if (error) throw new Error(error.message);
  revalidatePath(PATH);
}

export async function deleteExpenseFile(
  fileId: string,
  storagePath: string,
) {
  const { supabase } = await requireOwner();
  const { error: storageErr } = await supabase.storage
    .from(BUCKET)
    .remove([storagePath]);
  if (storageErr) throw new Error(storageErr.message);
  const { error: dbErr } = await supabase
    .from("files")
    .delete()
    .eq("id", fileId);
  if (dbErr) throw new Error(dbErr.message);
  revalidatePath(PATH);
}
