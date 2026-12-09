import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, Search, Bell } from "lucide-react";
import { useAuth } from "../context/auth";

export default function Topbar({ onMenu, title }: { onMenu: () => void; title: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/vehicles?search=${encodeURIComponent(term)}` : "/vehicles");
    setQ("");
  };

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b border-line bg-ink/80 px-4 backdrop-blur-xl md:px-6">
      <button
        className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-chalk md:hidden"
        onClick={onMenu}
        aria-label="Open navigation menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0">
        <p className="truncate font-display text-sm font-medium text-chalk">{title}</p>
        <p className="text-[11px] uppercase tracking-[0.14em] text-muted/80">SmartPark · Parking Operations</p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <form onSubmit={submitSearch} className="relative hidden md:block" role="search">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search registration…"
            aria-label="Search vehicles by registration"
            className="w-64 rounded-xl border border-line bg-surface py-2 pl-9 pr-12 text-sm text-chalk placeholder:text-muted/70 transition focus:border-lime/60 focus:outline-none focus:ring-1 focus:ring-lime/50"
          />
          <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-line bg-ink px-1.5 py-0.5 text-[10px] text-muted">
            ↵
          </kbd>
        </form>

        <button
          className="relative rounded-full p-2 text-muted transition hover:bg-white/5 hover:text-chalk"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-lime shadow-[0_0_8px_rgba(215,255,62,0.9)]" />
        </button>

        <div className="flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-lime to-lime/50 text-xs font-semibold text-black">
            {user?.name?.charAt(0) ?? "U"}
          </span>
          <span className="hidden text-sm text-chalk sm:inline">{user?.name}</span>
        </div>
      </div>
    </header>
  );
}
