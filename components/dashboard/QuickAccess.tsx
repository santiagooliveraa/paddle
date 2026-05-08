import Link from "next/link";
import { SECTION_BY_SLUG, type SectionSlug } from "@/lib/sections";
import { timeAgo } from "@/lib/files";

export type QuickAccessItem = {
  slug: SectionSlug;
  lastActivity: string;
};

export function QuickAccess({ items }: { items: QuickAccessItem[] }) {
  return (
    <section>
      <h2 className="font-mono text-[10px] uppercase tracking-[0.16em] text-fg-muted mb-3">
        Acceso rápido
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map(({ slug, lastActivity }) => {
          const section = SECTION_BY_SLUG[slug];
          const Icon = section.icon;
          return (
            <Link
              key={slug}
              href={section.href}
              className="group rounded-xl border border-border-soft bg-card hover:border-border hover:bg-card-hover transition-colors px-5 py-4 flex items-start gap-3"
            >
              <Icon className="h-4 w-4 shrink-0 text-fg-muted mt-0.5" />
              <div className="min-w-0">
                <div className="text-sm font-medium text-fg truncate">
                  {section.label}
                </div>
                <div className="font-mono text-[10px] text-fg-muted mt-0.5">
                  hace {timeAgo(lastActivity)}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
