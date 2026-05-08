import Link from "next/link";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";

type QuickAccessItem = {
  slug: SectionSlug;
  updated: string;
};

const ITEMS: QuickAccessItem[] = [
  { slug: "inspiration", updated: "actualizado hace 2h" },
  { slug: "product", updated: "actualizado hace 2 días" },
  { slug: "suppliers", updated: "actualizado hace 3 días" },
  { slug: "contracts", updated: "actualizado hace 1 semana" },
];

export function QuickAccess() {
  return (
    <section>
      <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-3">
        Acceso rápido
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {ITEMS.map(({ slug, updated }) => {
          const section = SECTION_BY_SLUG[slug];
          const Icon = section.icon;
          return (
            <Link
              key={slug}
              href={section.href}
              className="group rounded-xl border border-border-soft bg-card hover:border-border hover:bg-card-hover transition-colors overflow-hidden"
            >
              <div className="px-5 pt-4 pb-3 flex items-start gap-3">
                <Icon className="h-4 w-4 shrink-0 text-fg-muted mt-0.5" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-fg truncate">
                    {section.label}
                  </div>
                  <div className="font-mono text-[10px] text-fg-muted mt-0.5">
                    {updated}
                  </div>
                </div>
              </div>
              {/* Visual filler — placeholder until real thumbnails wire in */}
              <div className="h-24 bg-bg-soft border-t border-border-soft flex items-center justify-center">
                <span className="font-mono text-[9px] uppercase tracking-widest text-fg-muted">
                  {section.slug}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
