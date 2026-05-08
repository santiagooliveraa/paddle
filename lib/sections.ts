import {
  LayoutDashboard,
  Sparkles,
  Palette,
  Package,
  ScrollText,
  Factory,
  Megaphone,
  Store,
  DollarSign,
  Users,
  ListChecks,
  Activity,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type SectionSlug =
  | "dashboard"
  | "inspiration"
  | "brand"
  | "product"
  | "contracts"
  | "suppliers"
  | "marketing"
  | "sales"
  | "finance"
  | "meetings"
  | "roadmap"
  | "progress"
  | "expenses";

export type Section = {
  slug: SectionSlug;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Short description shown in placeholders / tooltips */
  description: string;
  /** Group divider before this item, used by the sidebar */
  groupBreakBefore?: boolean;
  /** Section is only visible to owner role (Santi) */
  ownerOnly?: boolean;
};

export const SECTIONS: readonly Section[] = [
  {
    slug: "dashboard",
    label: "Inicio",
    href: "/",
    icon: LayoutDashboard,
    description: "Resumen general de la marca",
  },
  {
    slug: "inspiration",
    label: "Inspiración",
    href: "/inspiration",
    icon: Sparkles,
    description: "Fotos, screenshots, vídeos y referencias de mood",
  },
  {
    slug: "brand",
    label: "Marca e Identidad",
    href: "/brand",
    icon: Palette,
    description: "Logos, tipografías, colores, guía de marca",
  },
  {
    slug: "product",
    label: "Producto",
    href: "/product",
    icon: Package,
    description: "Tech packs, fotos, muestras, fittings",
  },
  {
    slug: "contracts",
    label: "Contratos y Legal",
    href: "/contracts",
    icon: ScrollText,
    description: "Pacto de socios, MSA, acuerdos en PDF",
  },
  {
    slug: "suppliers",
    label: "Proveedores y Fabricación",
    href: "/suppliers",
    icon: Factory,
    description: "Contactos, muestras y comunicaciones con proveedores",
    groupBreakBefore: true,
  },
  {
    slug: "marketing",
    label: "Marketing y Contenido",
    href: "/marketing",
    icon: Megaphone,
    description: "Campañas, calendario de contenido, referencias",
  },
  {
    slug: "sales",
    label: "Ventas y Canales",
    href: "/sales",
    icon: Store,
    description: "Shopify, alianzas con clubes, retailers",
  },
  {
    slug: "finance",
    label: "Finanzas y KPIs",
    href: "/finance",
    icon: DollarSign,
    description: "Modelos financieros, proyecciones, facturas",
  },
  {
    slug: "meetings",
    label: "Reuniones y Notas",
    href: "/meetings",
    icon: Users,
    description: "Fechas, asistentes, notas, action items",
    groupBreakBefore: true,
  },
  {
    slug: "roadmap",
    label: "Hoja de Ruta y Tareas",
    href: "/roadmap",
    icon: ListChecks,
    description: "Timeline, hitos y tareas pendientes",
  },
  {
    slug: "progress",
    label: "Progreso",
    href: "/progress",
    icon: Activity,
    description: "Reportes diarios del equipo: qué hicieron, cuánto tiempo, archivos",
    groupBreakBefore: true,
  },
  {
    slug: "expenses",
    label: "Mis Gastos",
    href: "/expenses",
    icon: Wallet,
    description: "Gastos personales que invertiste en la marca, con facturas",
    groupBreakBefore: true,
    ownerOnly: true,
  },
] as const;

export const SECTION_BY_SLUG: Record<SectionSlug, Section> = SECTIONS.reduce(
  (acc, s) => {
    acc[s.slug] = s;
    return acc;
  },
  {} as Record<SectionSlug, Section>,
);
