import Link from "next/link";
import { formatShortDateEs, cn } from "@/lib/utils";

export type RoadmapItem = {
  id: string;
  title: string;
  due_date: string;
  status: "todo" | "in_progress" | "blocked" | "review";
};

const DOT: Record<RoadmapItem["status"], string> = {
  todo: "bg-fg-muted",
  in_progress: "bg-accent",
  blocked: "bg-danger",
  review: "bg-blue-400",
};

export function Roadmap({ items }: { items: RoadmapItem[] }) {
  return (
    <section className="rounded-xl border border-border-soft bg-card">
      <header className="px-5 pt-4 pb-3">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
          Próximos hitos
        </h2>
      </header>
      {items.length === 0 ? (
        <p className="px-5 py-8 text-sm text-fg-muted text-center">
          Sin tareas con fecha próxima.{" "}
          <Link href="/roadmap" className="text-fg-dim hover:text-fg underline">
            Crear una
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-border-soft">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href="/roadmap"
                className="flex items-center gap-4 px-5 py-3 hover:bg-card-hover transition-colors"
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full shrink-0",
                    DOT[item.status],
                  )}
                  aria-hidden
                />
                <span className="flex-1 truncate text-sm text-fg">
                  {item.title}
                </span>
                <span className="font-mono text-[11px] text-fg-muted whitespace-nowrap">
                  {formatShortDateEs(item.due_date)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
