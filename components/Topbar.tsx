"use client";

import { Bell, Menu, Search } from "lucide-react";

export function Topbar({
  email,
  onMenuClick,
}: {
  email: string;
  onMenuClick?: () => void;
}) {
  const initial = (email || "?").charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-10 border-b border-border-soft bg-bg/80 backdrop-blur supports-[backdrop-filter]:bg-bg/70">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-10">
        {/* Mobile hamburger */}
        {onMenuClick && (
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={onMenuClick}
            className="md:hidden p-2 -ml-2 rounded-md text-fg-dim hover:text-fg hover:bg-card transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        {/* Search */}
        <form
          action="/search"
          method="GET"
          className="flex-1 max-w-2xl md:mx-auto"
        >
          <label className="relative block">
            <span className="sr-only">Buscar</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-fg-muted" />
            <input
              type="search"
              name="q"
              placeholder="Buscar…"
              className="w-full h-10 rounded-full bg-card border border-border-soft pl-10 pr-4 text-sm placeholder:text-fg-muted focus:outline-none focus:border-border focus:bg-card-hover transition-colors"
            />
          </label>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Notifications"
            className="p-2 rounded-md text-fg-dim hover:text-fg hover:bg-card transition-colors"
          >
            <Bell className="h-5 w-5" />
          </button>
          <div
            className="h-9 w-9 rounded-full bg-card border border-border flex items-center justify-center text-xs font-mono text-fg-dim uppercase"
            title={email}
          >
            {initial}
          </div>
        </div>
      </div>
    </header>
  );
}
