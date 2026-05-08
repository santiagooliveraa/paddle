import { FileText, ListChecks, FolderOpen, Rocket } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { Roadmap } from "@/components/dashboard/Roadmap";
import { QuickAccess } from "@/components/dashboard/QuickAccess";
import { formatLongDate, greetingEs } from "@/lib/utils";

export default function DashboardPage() {
  const now = new Date();

  return (
    <div className="space-y-8">
      {/* Greeting */}
      <header>
        <h1 className="text-4xl font-semibold tracking-tight">
          {greetingEs(now)}
        </h1>
        <p className="mt-1 font-mono text-xs text-fg-muted">
          {formatLongDate(now, "es-ES")}
        </p>
      </header>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Archivos totales"
          value={247}
          hint="+12 esta semana"
          hintTone="success"
          icon={FileText}
        />
        <StatCard
          label="Tareas próximas"
          value={5}
          hint="2 vencen esta semana"
          hintTone="accent"
          icon={ListChecks}
        />
        <StatCard
          label="Proyectos activos"
          value={9}
          hint="Todo en marcha"
          icon={FolderOpen}
        />
        <StatCard
          label="Días al lanzamiento"
          value={143}
          hint="Q3 2026"
          icon={Rocket}
          valueAccent
        />
      </div>

      {/* Activity + Roadmap */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <RecentActivity />
        <Roadmap />
      </div>

      {/* Quick access */}
      <QuickAccess />
    </div>
  );
}
