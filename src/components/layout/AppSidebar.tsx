import { useLocation, Link } from "react-router-dom";
import { useAppContext } from "@/lib/app-context";
import { FilePlus, ListChecks, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { to: "/", label: "New Request", icon: FilePlus, roles: ["relationship_manager", "risk_manager"] as string[] },
  { to: "/submissions", label: "My Submissions", icon: ListChecks, roles: ["relationship_manager", "risk_manager"] as string[] },
  { to: "/approvals", label: "Approval Queue", icon: ShieldCheck, roles: ["risk_manager"] as string[] },
];

export function AppSidebar() {
  const { pathname } = useLocation();
  const { activeRole } = useAppContext();

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(activeRole));

  return (
    <aside className="w-56 shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col">
      <nav className="flex-1 py-4 px-3 space-y-1">
        {visibleItems.map((item) => {
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-sidebar-border">
        <p className="text-[11px] text-sidebar-muted">v1.0.0 · Enterprise</p>
      </div>
    </aside>
  );
}
