"use client";

import { useMemo, useState, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Wallet,
  X,
  Trash2,
  Loader2,
  Paperclip,
  Upload,
  ExternalLink,
} from "lucide-react";
import {
  createExpense,
  updateExpense,
  deleteExpense,
  registerExpenseFiles,
  deleteExpenseFile,
  type Currency,
  type ExpenseInput,
} from "@/lib/expense-actions";
import { createClient } from "@/lib/supabase/client";
import { buildStoragePath, fileKindFor, formatBytes } from "@/lib/files";
import { formatShortDateEs, cn } from "@/lib/utils";
import type { FileKind } from "@/types";

const BUCKET = "paddle";
const MAX_BYTES = 50 * 1024 * 1024;

const CURRENCY_OPTIONS: Currency[] = ["USD", "EUR", "ARS", "MXN"];
const CURRENCY_SYMBOL: Record<Currency, string> = {
  USD: "$",
  EUR: "€",
  ARS: "$",
  MXN: "$",
};

export type Invoice = {
  id: string;
  name: string;
  kind: FileKind;
  storage_path: string;
  size_bytes: number;
  signedUrl: string | null;
};

export type Expense = {
  id: string;
  entry_date: string;
  concept: string;
  amount_cents: number;
  currency: Currency;
  notes: string;
  created_at: string;
  invoices: Invoice[];
};

const NEW_ID = "__new__";

export function ExpensesView({ expenses }: { expenses: Expense[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filterCurrency, setFilterCurrency] = useState<Currency | "all">("all");

  const allCurrencies = useMemo(() => {
    const set = new Set<Currency>();
    for (const e of expenses) set.add(e.currency);
    return Array.from(set);
  }, [expenses]);

  const filtered =
    filterCurrency === "all"
      ? expenses
      : expenses.filter((e) => e.currency === filterCurrency);

  const totalsByCurrency = useMemo(() => {
    const map = new Map<Currency, number>();
    for (const e of filtered) {
      map.set(e.currency, (map.get(e.currency) ?? 0) + e.amount_cents);
    }
    return Array.from(map.entries()).sort();
  }, [filtered]);

  const monthly = useMemo(() => buildMonthly(filtered), [filtered]);

  const blank: Expense = {
    id: NEW_ID,
    entry_date: new Date().toISOString().slice(0, 10),
    concept: "",
    amount_cents: 0,
    currency: "USD",
    notes: "",
    created_at: new Date().toISOString(),
    invoices: [],
  };
  const active =
    activeId === NEW_ID ? blank : expenses.find((e) => e.id === activeId) ?? null;

  return (
    <div className="space-y-6">
      <SummaryCards totals={totalsByCurrency} count={filtered.length} />

      {monthly.length > 0 && <MonthlyChart data={monthly} />}

      <div className="flex items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          <FilterChip
            active={filterCurrency === "all"}
            onClick={() => setFilterCurrency("all")}
            label="Todas las monedas"
            count={expenses.length}
          />
          {allCurrencies.map((c) => (
            <FilterChip
              key={c}
              active={filterCurrency === c}
              onClick={() => setFilterCurrency(c)}
              label={c}
              count={expenses.filter((e) => e.currency === c).length}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setActiveId(NEW_ID)}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-4 h-9 text-sm font-medium hover:brightness-95 transition"
        >
          <Plus className="h-4 w-4" />
          Nuevo gasto
        </button>
      </div>

      {expenses.length === 0 ? (
        <button
          type="button"
          onClick={() => setActiveId(NEW_ID)}
          className="w-full rounded-xl border border-dashed border-border-soft bg-card/30 hover:bg-card/50 hover:border-border px-6 py-12 text-center text-fg-muted hover:text-fg-dim transition-colors text-sm"
        >
          <Wallet className="h-5 w-5 mx-auto mb-2 opacity-60" />
          Sin gastos registrados. Click para añadir el primero.
        </button>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-fg-muted text-center py-8">
          No hay gastos en esta moneda.
        </p>
      ) : (
        <div className="rounded-xl border border-border-soft bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-fg-muted border-b border-border-soft">
              <tr className="font-mono text-[10px] uppercase tracking-wider">
                <th className="text-left px-5 py-3 font-normal">Fecha</th>
                <th className="text-left px-5 py-3 font-normal">Concepto</th>
                <th className="text-right px-5 py-3 font-normal">Monto</th>
                <th className="text-center px-5 py-3 font-normal">Factura</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {filtered.map((e) => (
                <tr
                  key={e.id}
                  className="hover:bg-card-hover transition-colors cursor-pointer"
                  onClick={() => setActiveId(e.id)}
                >
                  <td className="px-5 py-3 font-mono text-[12px] text-fg-dim whitespace-nowrap">
                    {formatShortDateEs(e.entry_date)}
                  </td>
                  <td className="px-5 py-3 text-fg">
                    <div className="font-medium truncate">{e.concept}</div>
                    {e.notes && (
                      <div className="text-xs text-fg-muted line-clamp-1">
                        {e.notes}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums whitespace-nowrap">
                    <span className="text-fg font-medium">
                      {CURRENCY_SYMBOL[e.currency]}
                      {formatAmount(e.amount_cents)}
                    </span>
                    <span className="ml-1 font-mono text-[10px] text-fg-muted">
                      {e.currency}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-center">
                    {e.invoices.length > 0 ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-fg-dim">
                        <Paperclip className="h-3 w-3" />
                        {e.invoices.length}
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-fg-muted">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                      Editar
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {active && (
        <ExpenseEditor
          expense={active}
          isNew={active.id === NEW_ID}
          onClose={() => setActiveId(null)}
        />
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 h-6 font-mono text-[11px] transition-colors border",
        active
          ? "bg-accent text-bg border-accent"
          : "bg-card border-border-soft text-fg-dim hover:text-fg hover:border-border",
      )}
    >
      {label}
      <span
        className={cn(
          "tabular-nums",
          active ? "text-bg/70" : "text-fg-muted",
        )}
      >
        {count}
      </span>
    </button>
  );
}

function SummaryCards({
  totals,
  count,
}: {
  totals: Array<[Currency, number]>;
  count: number;
}) {
  if (totals.length === 0) {
    return (
      <div className="rounded-xl border border-border-soft bg-card px-6 py-8 text-center">
        <Wallet className="h-5 w-5 mx-auto mb-2 text-fg-muted" />
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
          Total invertido
        </p>
        <p className="mt-2 text-4xl font-semibold tabular-nums text-fg">$0</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {totals.map(([currency, amount]) => (
        <div
          key={currency}
          className="rounded-xl border border-border-soft bg-card px-5 py-5"
        >
          <div className="flex items-start justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
              Total invertido · {currency}
            </span>
            <Wallet className="h-4 w-4 text-fg-muted" />
          </div>
          <div className="mt-3 text-4xl font-semibold tracking-tight tabular-nums text-accent">
            {CURRENCY_SYMBOL[currency]}
            {formatAmount(amount)}
          </div>
          <div className="mt-1 font-mono text-[11px] text-fg-muted">
            {count} {count === 1 ? "gasto" : "gastos"}
          </div>
        </div>
      ))}
    </div>
  );
}

function MonthlyChart({
  data,
}: {
  data: Array<{ month: string; label: string; total: number; currency: Currency }>;
}) {
  const max = Math.max(...data.map((d) => d.total));
  return (
    <section>
      <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-3">
        Gasto mensual · últimos 6 meses
      </h2>
      <div className="rounded-xl border border-border-soft bg-card p-5">
        <div className="flex items-end justify-between gap-3 h-32">
          {data.map((d) => {
            const ratio = max > 0 ? d.total / max : 0;
            return (
              <div
                key={d.month}
                className="flex-1 flex flex-col items-center justify-end gap-2 min-w-0"
              >
                <span className="font-mono text-[9px] tabular-nums text-fg-dim">
                  {d.total > 0
                    ? `${CURRENCY_SYMBOL[d.currency]}${formatAmount(d.total, true)}`
                    : ""}
                </span>
                <div
                  className={cn(
                    "w-full rounded-t bg-accent/60 transition-all",
                    d.total === 0 && "bg-border-soft",
                  )}
                  style={{ height: `${Math.max(ratio * 100, d.total > 0 ? 4 : 1)}%` }}
                />
                <span className="font-mono text-[10px] uppercase text-fg-muted">
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ExpenseEditor({
  expense,
  isNew,
  onClose,
}: {
  expense: Expense;
  isNew: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState(expense.entry_date);
  const [concept, setConcept] = useState(expense.concept);
  const [amountStr, setAmountStr] = useState(
    isNew ? "" : (expense.amount_cents / 100).toString(),
  );
  const [currency, setCurrency] = useState<Currency>(expense.currency);
  const [notes, setNotes] = useState(expense.notes);
  const [pending, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);

  const save = () => {
    const amount = parseFloat(amountStr);
    if (Number.isNaN(amount) || amount < 0) {
      alert("El monto debe ser un número positivo.");
      return;
    }
    startTransition(async () => {
      try {
        const payload: ExpenseInput = {
          entry_date: date,
          concept,
          amount_cents: Math.round(amount * 100),
          currency,
          notes,
        };
        if (isNew) {
          const { id } = await createExpense(payload);
          onClose();
          router.push(`/expenses?focus=${id}`);
          router.refresh();
        } else {
          await updateExpense(expense.id, payload);
          onClose();
          router.refresh();
        }
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const remove = () => {
    if (!confirm("¿Borrar este gasto y sus facturas? No se puede deshacer.")) return;
    startTransition(async () => {
      try {
        await deleteExpense(expense.id);
        onClose();
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const onPickFiles = async (files: FileList | File[]) => {
    if (isNew) {
      alert("Guarda primero el gasto, luego adjunta las facturas.");
      return;
    }
    const list = Array.from(files);
    if (list.length === 0) return;
    setUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("No autenticado");

      const successRows: Array<{
        name: string;
        kind: ReturnType<typeof fileKindFor>;
        storage_path: string;
        size_bytes: number;
      }> = [];

      for (const file of list) {
        if (file.size > MAX_BYTES) {
          alert(`"${file.name}" supera ${formatBytes(MAX_BYTES)}.`);
          continue;
        }
        const path = buildStoragePath("expenses", user.id, file.name);
        const { error } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type || undefined,
          });
        if (error) {
          alert(`Error subiendo ${file.name}: ${error.message}`);
          continue;
        }
        successRows.push({
          name: file.name,
          kind: fileKindFor(file),
          storage_path: path,
          size_bytes: file.size,
        });
      }

      if (successRows.length > 0) {
        await registerExpenseFiles(expense.id, successRows);
        router.refresh();
      }
    } finally {
      setUploading(false);
    }
  };

  const removeInvoice = (file: Invoice) => {
    if (!confirm(`¿Borrar factura "${file.name}"?`)) return;
    startTransition(async () => {
      try {
        await deleteExpenseFile(file.id, file.storage_path);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-bg/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-8"
      onClick={onClose}
    >
      <div
        className="bg-card border border-border rounded-xl w-full max-w-xl max-h-full flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="px-5 py-3 border-b border-border-soft flex items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
            {isNew ? "Nuevo gasto" : "Editar gasto"}
          </span>
          <div className="flex-1" />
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
          <input
            type="text"
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder="Concepto · ej. Vuelo a Lisboa para visita proveedor"
            maxLength={200}
            autoFocus={isNew}
            className="w-full bg-transparent border-0 outline-none text-xl font-semibold text-fg placeholder:text-fg-muted"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Fecha">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm focus:outline-none focus:border-border"
              />
            </Field>
            <Field label="Monto">
              <input
                type="number"
                step="0.01"
                min="0"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm tabular-nums focus:outline-none focus:border-border"
              />
            </Field>
            <Field label="Moneda">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="w-full h-9 rounded-md bg-bg-soft border border-border-soft px-3 text-sm focus:outline-none focus:border-border"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Notas (opcional)">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Detalles, contexto, justificación…"
              className="w-full rounded-md bg-bg-soft border border-border-soft px-3 py-2 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border resize-none"
            />
          </Field>

          {!isNew && (
            <Field label="Facturas">
              <input
                ref={inputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) onPickFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="w-full rounded-md border border-dashed border-border-soft hover:border-border bg-bg-soft px-3 py-2.5 text-xs text-fg-dim hover:text-fg disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploading ? "Subiendo…" : "Adjuntar factura (PDF, imagen)"}
              </button>

              {expense.invoices.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {expense.invoices.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex items-center gap-2 rounded-md bg-bg-soft border border-border-soft px-3 py-1.5 text-xs"
                    >
                      <Paperclip className="h-3 w-3 text-fg-muted shrink-0" />
                      <span className="flex-1 truncate text-fg">{inv.name}</span>
                      <span className="font-mono text-[10px] text-fg-muted whitespace-nowrap">
                        {formatBytes(inv.size_bytes)}
                      </span>
                      {inv.signedUrl && (
                        <a
                          href={inv.signedUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Abrir"
                          className="p-1 rounded text-fg-muted hover:text-fg"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => removeInvoice(inv)}
                        aria-label="Borrar factura"
                        className="p-1 rounded text-fg-muted hover:text-danger"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Field>
          )}
        </div>

        <footer className="px-5 py-3 border-t border-border-soft flex items-center gap-2">
          {!isNew && (
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              aria-label="Borrar gasto"
              className="p-2 rounded-md text-fg-muted hover:text-danger hover:bg-danger/10 transition-colors disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <div className="flex-1" />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-4 h-8 text-xs text-fg-dim hover:text-fg transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={save}
            disabled={pending || !concept.trim() || !amountStr}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent text-bg px-4 h-8 text-xs font-medium hover:brightness-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pending && <Loader2 className="h-3 w-3 animate-spin" />}
            {isNew ? "Crear" : "Guardar"}
          </button>
        </footer>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function formatAmount(cents: number, compact = false): string {
  const n = cents / 100;
  if (compact && n >= 1000) {
    return n >= 1_000_000 ? (n / 1_000_000).toFixed(1) + "M" : (n / 1000).toFixed(1) + "k";
  }
  return n.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const MONTHS_ES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function buildMonthly(expenses: Expense[]): Array<{
  month: string;
  label: string;
  total: number;
  currency: Currency;
}> {
  // Get the dominant currency in the filtered set (or USD fallback)
  const counts = new Map<Currency, number>();
  for (const e of expenses) counts.set(e.currency, (counts.get(e.currency) ?? 0) + 1);
  let primaryCurrency: Currency = "USD";
  let max = 0;
  for (const [c, n] of counts) {
    if (n > max) {
      max = n;
      primaryCurrency = c;
    }
  }

  const now = new Date();
  const months: Array<{ month: string; label: string; total: number; currency: Currency }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    months.push({
      month: key,
      label: MONTHS_ES[d.getMonth()],
      total: 0,
      currency: primaryCurrency,
    });
  }
  for (const e of expenses) {
    if (e.currency !== primaryCurrency) continue;
    const key = e.entry_date.slice(0, 7);
    const m = months.find((mm) => mm.month === key);
    if (m) m.total += e.amount_cents;
  }
  return months;
}
