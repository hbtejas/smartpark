import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  SquareParking,
  CarFront,
  LogIn,
  LogOut,
  History,
  CreditCard,
  BarChart3,
  Users,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/auth";
import { cn } from "../lib/utils";

interface Item {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const items: Item[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/parking-slots", label: "Parking Slots", icon: SquareParking },
  { to: "/vehicles", label: "Vehicle Management", icon: CarFront },
  { to: "/vehicle-entry", label: "Vehicle Entry", icon: LogIn },
  { to: "/vehicle-exit", label: "Vehicle Exit", icon: LogOut },
  { to: "/parking-sessions", label: "Parking Sessions", icon: History },
  { to: "/payments", label: "Payments", icon: CreditCard },
  { to: "/reports", label: "Reports", icon: BarChart3, adminOnly: true },
  { to: "/users", label: "User Management", icon: Users, adminOnly: true },
  { to: "/settings", label: "Settings", icon: Settings, adminOnly: true },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();

  return (
    <>
      {open && <div className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm md:hidden" onClick={onClose} />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-line bg-[#08080A] transition-transform duration-300 md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center border-b border-line px-5">
          <NavLink to="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime">
              <ShieldCheck className="h-5 w-5 text-black" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-chalk">SmartPark</span>
          </NavLink>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          <p className="px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted/70">Operations</p>
          {items
            .filter((i) => !i.adminOnly || user?.role === "ADMIN")
            .map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/dashboard"}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                    isActive
                      ? "bg-lime font-medium text-black"
                      : "text-muted hover:bg-white/5 hover:text-chalk"
                  )
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
        </nav>

        <div className="border-t border-line p-3">
          <div className="mb-3 flex items-center justify-between rounded-xl border border-line bg-surface/60 px-3 py-2">
            <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-muted">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime/70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lime" />
              </span>
              System online
            </span>
            <span className="text-[10px] font-medium text-lime">LIVE</span>
          </div>
          <div className="mb-2 flex items-center gap-2.5 rounded-xl px-2 py-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-lime to-lime/50 text-xs font-semibold text-black">
              {user?.name?.charAt(0) ?? "U"}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-chalk">{user?.name}</p>
              <p className="text-[11px] uppercase tracking-wide text-muted">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted transition hover:bg-white/5 hover:text-chalk"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
