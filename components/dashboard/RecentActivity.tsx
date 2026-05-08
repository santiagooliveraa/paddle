import Link from "next/link";
import {
  Upload,
  StickyNote,
  FileText,
  UserPlus,
  ScrollText,
  Image as ImageIcon,
  type LucideIcon,
} from "lucide-react";

type ActivityItem = {
  icon: LucideIcon;
  title: string;
  section: string;
  href: string;
  time: string;
};

const ACTIVITY: ActivityItem[] = [
  {
    icon: Upload,
    title: "Subiste 4 fotos a Inspiración",
    section: "Inspiración",
    href: "/inspiration",
    time: "hace 2h",
  },
  {
    icon: StickyNote,
    title: "Añadiste nota: llamada con Reserve Padel",
    section: "Reuniones",
    href: "/meetings",
    time: "ayer",
  },
  {
    icon: FileText,
    title: "Actualizado tech pack del Polo Signature",
    section: "Producto",
    href: "/product",
    time: "hace 2 días",
  },
  {
    icon: UserPlus,
    title: "Nuevo proveedor: A. Sampaio Portugal",
    section: "Proveedores",
    href: "/suppliers",
    time: "hace 3 días",
  },
  {
    icon: ScrollText,
    title: "Pacto de Socios V3.1 finalizado",
    section: "Contratos",
    href: "/contracts",
    time: "hace 1 semana",
  },
  {
    icon: ImageIcon,
    title: "Moodboard Miami Open 2026 creado",
    section: "Marketing",
    href: "/marketing",
    time: "hace 1 semana",
  },
];

export function RecentActivity() {
  return (
    <section className="rounded-xl border border-border-soft bg-card">
      <header className="px-5 pt-4 pb-3">
        <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted">
          Actividad reciente
        </h2>
      </header>
      <ul className="divide-y divide-border-soft">
        {ACTIVITY.map((item, i) => {
          const Icon = item.icon;
          return (
            <li key={i}>
              <Link
                href={item.href}
                className="flex items-center gap-4 px-5 py-3 hover:bg-card-hover transition-colors"
              >
                <Icon className="h-4 w-4 shrink-0 text-fg-muted" />
                <span className="flex-1 truncate text-sm text-fg">
                  {item.title}
                </span>
                <span className="hidden md:inline-block font-mono text-[10px] uppercase tracking-wider text-fg-muted whitespace-nowrap">
                  {item.section}
                </span>
                <span className="font-mono text-[11px] text-fg-muted whitespace-nowrap min-w-[80px] text-right">
                  {item.time}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
