"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, X } from "lucide-react";
import { SECTIONS } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/(app)/actions";

export function Sidebar({
  email,
  isOwner = false,
  mobileOpen = false,
  onMobileClose,
}: {
  email: string;
  isOwner?: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  const pathname = usePathname();
  const initial = (email || "?").charAt(0).toUpperCase();
  const handle = email.split("@")[0] || "user";

  const visibleSections = SECTIONS.filter((s) => !s.ownerOnly || isOwner);

  const asideClass = cn(
    "shrink-0 flex-col border-r border-border-soft bg-bg",
    "md:flex md:w-64 lg:w-72",
    mobileOpen ? "fixed inset-y-0 left-0 z-50 w-72 flex" : "hidden",
  );

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-bg/70 backdrop-blur-sm md:hidden"
          onClick={onMobileClose}
          aria-hidden
        />
      )}
      <aside className={asideClass}>
        <div className="px-6 pt-6 pb-8 flex items-center justify-between">
          <Link
            href="/"
            className="font-mono text-lg font-medium tracking-tight text-fg"
          >
            [PADDLE].
          </Link>
          {onMobileClose && (
            <button
              type="button"
              aria-label="Cerrar menú"
              onClick={onMobileClose}
              className="md:hidden p-1 rounded text-fg-muted hover:text-fg hover:bg-card"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 overflow-y-auto">
          <ul className="space-y-1">
            {visibleSections.map((s) => {
              const isActive =
                s.href === "/"
                  ? pathname === "/"
                  : pathname === s.href || pathname.startsWith(s.href + "/");
              const Icon = s.icon;
              return (
                <li
                  key={s.slug}
                  className={cn(
                    s.groupBreakBefore && "pt-4 mt-4 border-t border-border-soft",
                  )}
                >
                  <Link
                    href={s.href}
                    className={cn(
                      "group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-card text-fg"
                        : "text-fg-dim hover:bg-card hover:text-fg",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isActive
                          ? "text-fg"
                          : "text-fg-muted group-hover:text-fg-dim",
                      )}
                    />
                    <span className="truncate">{s.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-border-soft p-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 rounded-full bg-card border border-border flex items-center justify-center text-xs font-mono text-fg-dim uppercase">
              {initial}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-fg truncate">
                {handle}
              </div>
              <div
                className="text-xs text-fg-muted font-mono truncate"
                title={email}
              >
                {email}
              </div>
            </div>
            <form action={signOut}>
              <button
                type="submit"
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="p-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-card transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
