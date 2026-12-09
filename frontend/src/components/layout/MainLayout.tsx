import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../Sidebar";
import Topbar from "../Topbar";

const titles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/parking-slots": "Parking Slots",
  "/vehicles": "Vehicle Management",
  "/vehicle-entry": "Vehicle Entry",
  "/vehicle-exit": "Vehicle Exit",
  "/parking-sessions": "Parking Sessions",
  "/payments": "Payments",
  "/reports": "Reports & Analytics",
  "/users": "User Management",
  "/settings": "Settings",
};

export default function MainLayout({ children }: { children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="relative min-h-screen bg-ink">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_-15%,rgba(215,255,62,0.07),transparent_60%)]" />
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="relative md:pl-64">
        <Topbar onMenu={() => setOpen(true)} title={titles[pathname] ?? "SmartPark"} />
        <main className="mx-auto max-w-7xl p-4 md:p-8">
          <div key={pathname} className="animate-fade-up">
            {children ?? <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
}
