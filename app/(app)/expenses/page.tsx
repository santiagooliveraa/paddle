import { Wallet, Lock } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUserOrNull } from "@/lib/auth";
import {
  ExpensesView,
  type Expense,
  type Invoice,
} from "@/components/expenses/ExpensesView";
import { SECTION_BY_SLUG } from "@/lib/sections";
import type { FileKind } from "@/types";

const BUCKET = "paddle";
const SIGN_TTL = 60 * 60 * 24; // 24h

export default async function ExpensesPage() {
  const me = await getCurrentUserOrNull();
  if (!me || !me.isOwner) redirect("/");

  const meta = SECTION_BY_SLUG.expenses;
  const supabase = await createClient();

  const [expensesRes, filesRes] = await Promise.all([
    supabase
      .from("expenses")
      .select("id, entry_date, concept, amount_cents, currency, notes, created_at")
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("files")
      .select("id, name, kind, storage_path, size_bytes, expense_id")
      .not("expense_id", "is", null),
  ]);

  if (expensesRes.error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-sm">
        <div className="font-medium mb-1">No se pudieron cargar los gastos</div>
        <p className="text-fg-dim">{expensesRes.error.message}</p>
      </div>
    );
  }

  type RawFile = {
    id: string;
    name: string;
    kind: string;
    storage_path: string;
    size_bytes: number;
    expense_id: string | null;
  };
  const filesByExpense = new Map<string, RawFile[]>();
  for (const f of (filesRes.data ?? []) as RawFile[]) {
    if (!f.expense_id) continue;
    const arr = filesByExpense.get(f.expense_id) ?? [];
    arr.push(f);
    filesByExpense.set(f.expense_id, arr);
  }

  // Sign all invoice URLs in one batch
  const allPaths = (filesRes.data ?? []).map((f) => f.storage_path);
  const signedMap = new Map<string, string>();
  if (allPaths.length > 0) {
    const { data: signed } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(allPaths, SIGN_TTL);
    for (const s of signed ?? []) {
      if (s.signedUrl && s.path) signedMap.set(s.path, s.signedUrl);
    }
  }

  const expenses: Expense[] = (expensesRes.data ?? []).map((e) => {
    const rawInvoices = filesByExpense.get(e.id) ?? [];
    const invoices: Invoice[] = rawInvoices.map((f) => ({
      id: f.id,
      name: f.name,
      kind: f.kind as FileKind,
      storage_path: f.storage_path,
      size_bytes: f.size_bytes,
      signedUrl: signedMap.get(f.storage_path) ?? null,
    }));
    return {
      id: e.id,
      entry_date: e.entry_date,
      concept: e.concept,
      amount_cents: e.amount_cents,
      currency: e.currency as Expense["currency"],
      notes: e.notes,
      created_at: e.created_at,
      invoices,
    };
  });

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between gap-6">
        <div>
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-md bg-card border border-border-soft flex items-center justify-center">
              <Wallet className="h-4 w-4 text-fg-dim" />
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">{meta.label}</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 text-accent border border-accent/30 px-2.5 h-6 font-mono text-[10px] uppercase tracking-wider">
              <Lock className="h-3 w-3" />
              Privado
            </span>
          </div>
          <p className="mt-2 text-fg-dim text-sm max-w-xl">{meta.description}</p>
        </div>
      </header>

      <ExpensesView expenses={expenses} />
    </div>
  );
}
