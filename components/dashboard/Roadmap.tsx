import { cn } from "@/lib/utils";

type RoadmapItem = {
  title: string;
  date: string;
  status: "pending" | "done" | "blocked";
};

const ROADMAP: RoadmapItem[] = [
  { title: "Contratar abogado de startups en Miami", date: "15 may", status: "pending" },
  { title: "Pedido de muestras · lote 1", date: "20 may", status: "pending" },
  { title: "Cerrar nombre de la marca", date: "22 may", status: "done" },
  { title: "Constitución de la LLC en Sunbiz", date: "28 may", status: "blocked" },
  { title: "Primeras muestras recibidas", date: "3 jun", status: "pending" },
];

const dotClass: Record<RoadmapItem["status"], string> = {
  pending: "bg-accent",
  done: "bg-success",
  blocked: "bg-danger",
};

export function Roadmap() {
  return (
    <section className="rounded-xl border border-border-soft bg-card">
      <header className="px-5 pt-4 pb-3">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
          Hoja de ruta · próximos 30 días
        </h2>
      </header>
      <ul className="divide-y divide-border-soft">
        {ROADMAP.map((item, i) => (
          <li
            key={i}
            className="flex items-center gap-4 px-5 py-3"
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full shrink-0",
                dotClass[item.status],
              )}
            />
            <span className="flex-1 truncate text-sm text-fg">{item.title}</span>
            <span className="font-mono text-[11px] text-fg-muted whitespace-nowrap">
              {item.date}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
