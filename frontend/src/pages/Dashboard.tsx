import { useQuery } from "@tanstack/react-query";
import {
  Car,
  ParkingSquare,
  CircleParking,
  IndianRupee,
  CalendarDays,
  Activity,
  Percent,
  TrendingUp,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { dashboardApi } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge, Button, EmptyState, ErrorState, Skeleton } from "../components/ui/primitives";
import { statusVariant } from "../lib/status";
import { formatCurrency, formatDateTime, formatDuration } from "../lib/utils";

const COLORS = ["#D7FF3E", "#F5F5F2", "#FBBF24", "#F87171"];

const tooltipContentStyle = {
  background: "#17171A",
  border: "1px solid #26262B",
  borderRadius: 12,
  color: "#F5F5F2",
  boxShadow: "0 20px 60px -30px rgba(0,0,0,0.9)",
};
const tooltipLabelStyle = { color: "#A1A1A8", fontSize: 12 };
const axisTick = { fill: "#A1A1A8", fontSize: 12 };

type Tone = "lime" | "sky" | "rose" | "amber" | "emerald" | "violet";

const toneClasses: Record<Tone, string> = {
  lime: "bg-lime/10 text-lime ring-lime/20",
  sky: "bg-sky-400/10 text-sky-300 ring-sky-400/20",
  rose: "bg-rose-400/10 text-rose-300 ring-rose-400/20",
  amber: "bg-amber-400/10 text-amber-300 ring-amber-400/20",
  emerald: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
  violet: "bg-violet-400/10 text-violet-300 ring-violet-400/20",
};

export default function Dashboard() {
  const stats = useQuery({ queryKey: ["dash-stats"], queryFn: dashboardApi.stats, refetchInterval: 20000, refetchIntervalInBackground: false });
  const revenue = useQuery({ queryKey: ["dash-revenue"], queryFn: () => dashboardApi.revenue("week"), refetchInterval: 20000, refetchIntervalInBackground: false });
  const activity = useQuery({ queryKey: ["dash-activity"], queryFn: dashboardApi.activity, refetchInterval: 20000, refetchIntervalInBackground: false });
  const occupancy = useQuery({ queryKey: ["dash-occupancy"], queryFn: dashboardApi.occupancy, refetchInterval: 20000, refetchIntervalInBackground: false });
  const recent = useQuery({ queryKey: ["dash-recent"], queryFn: dashboardApi.recentEntries });
  const logs = useQuery({ queryKey: ["dash-logs"], queryFn: dashboardApi.recentActivity });

  if (stats.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }
  if (stats.isError) {
    return <ErrorState title="Dashboard unavailable" message="Could not load dashboard statistics." onRetry={() => stats.refetch()} />;
  }

  const s = stats.data?.data;
  const occupancyPct = Math.max(0, Math.min(100, Number(s?.occupancyPercentage ?? 0)));

  const cards: { label: string; value: React.ReactNode; icon: React.ComponentType<{ className?: string }>; tone: Tone }[] = [
    { label: "Total spaces", value: s?.totalSpaces ?? 0, icon: ParkingSquare, tone: "lime" },
    { label: "Available", value: s?.availableSpaces ?? 0, icon: CircleParking, tone: "emerald" },
    { label: "Occupied", value: s?.occupiedSpaces ?? 0, icon: Car, tone: "rose" },
    { label: "Vehicles today", value: s?.vehiclesToday ?? 0, icon: CalendarDays, tone: "sky" },
    { label: "Currently parked", value: s?.vehiclesCurrentlyParked ?? 0, icon: Activity, tone: "amber" },
    { label: "Revenue today", value: formatCurrency(s?.todayRevenue), icon: IndianRupee, tone: "emerald" },
    { label: "Revenue this month", value: formatCurrency(s?.monthlyRevenue), icon: TrendingUp, tone: "violet" },
    { label: "Occupancy", value: `${occupancyPct}%`, icon: Percent, tone: "lime" },
  ];

  const isRefreshing = stats.isFetching || revenue.isFetching || activity.isFetching || occupancy.isFetching;

  const refreshAll = () => {
    stats.refetch();
    revenue.refetch();
    activity.refetch();
    occupancy.refetch();
    recent.refetch();
    logs.refetch();
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-muted">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime/70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lime" />
            </span>
            Live operations
          </p>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-chalk md:text-3xl">Today at a glance</h1>
          <p className="mt-1 text-sm text-muted">Occupancy, revenue and vehicle flow refresh automatically every 20 seconds.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={refreshAll} disabled={isRefreshing}>
          <RefreshCw className={isRefreshing ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card
            key={c.label}
            className="group relative overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-lime/25"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 rounded-full bg-lime/[0.06] blur-2xl transition group-hover:bg-lime/10" />
            <CardContent className="flex items-start justify-between p-5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{c.label}</p>
                <p className="mt-2 truncate font-display text-2xl font-semibold text-chalk">{c.value}</p>
              </div>
              <span className={`rounded-xl p-2 ring-1 ring-inset ${toneClasses[c.tone]}`}>
                <c.icon className="h-5 w-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-6">
          <div className="flex items-center gap-4">
            <div className="relative flex h-16 w-16 items-center justify-center">
              <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#26262B" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15.5"
                  fill="none"
                  stroke="#D7FF3E"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={`${(occupancyPct / 100) * 97.4} 97.4`}
                />
              </svg>
              <span className="absolute font-display text-sm font-semibold text-chalk">{occupancyPct}%</span>
            </div>
            <div>
              <p className="font-display text-base font-semibold text-chalk">Lot occupancy</p>
              <p className="text-sm text-muted">
                {s?.occupiedSpaces ?? 0} of {s?.totalSpaces ?? 0} bays in use · {s?.availableSpaces ?? 0} free
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="success">{s?.availableSpaces ?? 0} available</Badge>
            <Badge variant="danger">{s?.occupiedSpaces ?? 0} occupied</Badge>
            <Badge variant="warning">{s?.vehiclesCurrentlyParked ?? 0} on site</Badge>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Revenue — last 7 days</CardTitle>
              <p className="mt-1 text-sm text-muted">Payments recorded at exit</p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-muted" />
          </CardHeader>
          <CardContent>
            {revenue.data?.data?.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={revenue.data.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#26262B" vertical={false} />
                  <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} width={48} />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                    contentStyle={tooltipContentStyle}
                    labelStyle={tooltipLabelStyle}
                    itemStyle={{ color: "#F5F5F2" }}
                    formatter={(v) => formatCurrency(Number(v))}
                  />
                  <Bar dataKey="revenue" fill="#D7FF3E" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No revenue in this period" description="Completed exits with payments will appear here." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Vehicle activity — last 7 days</CardTitle>
              <p className="mt-1 text-sm text-muted">Entries versus exits</p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-muted" />
          </CardHeader>
          <CardContent>
            {activity.data?.data?.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={activity.data.data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#26262B" vertical={false} />
                  <XAxis dataKey="date" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} width={36} />
                  <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} itemStyle={{ color: "#F5F5F2" }} />
                  <Legend wrapperStyle={{ color: "#A1A1A8", fontSize: 12 }} />
                  <Line type="monotone" dataKey="entries" stroke="#D7FF3E" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                  <Line type="monotone" dataKey="exits" stroke="#F5F5F2" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No activity yet" description="Vehicle movement will show up here." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Occupancy by vehicle type</CardTitle>
            <p className="mt-1 text-sm text-muted">Configuration across all floors</p>
          </CardHeader>
          <CardContent>
            {occupancy.data?.data?.length ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={occupancy.data.data}
                    dataKey="total"
                    nameKey="vehicleType"
                    innerRadius={58}
                    outerRadius={100}
                    paddingAngle={3}
                    stroke="none"
                    label={(e: any) => e.vehicleType}
                  >
                    {occupancy.data.data.map((_: unknown, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} itemStyle={{ color: "#F5F5F2" }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No slots configured" description="Add parking slots to see the breakdown." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity log</CardTitle>
            <p className="mt-1 text-sm text-muted">Latest actions by operators</p>
          </CardHeader>
          <CardContent>
            {logs.data?.data?.length ? (
              <ul className="divide-y divide-line/70">
                {logs.data.data.slice(0, 8).map((log: any) => (
                  <li key={log.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <div className="min-w-0">
                      <span className="font-medium capitalize text-chalk">{log.action.replaceAll("_", " ").toLowerCase()}</span>
                      <span className="ml-2 text-muted">{log.user?.name ?? "System"}</span>
                    </div>
                    <span className="shrink-0 text-xs text-muted">{formatDateTime(log.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No activity recorded" description="Operator actions appear here." />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Recent vehicle entries</CardTitle>
            <p className="mt-1 text-sm text-muted">The latest check-ins across the lot</p>
          </div>
          <Badge variant="outline">last 6</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {recent.data?.data?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-elevated/60 text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                  <tr>
                    <th className="px-5 py-3 font-medium">Registration</th>
                    <th className="px-5 py-3 font-medium">Type</th>
                    <th className="px-5 py-3 font-medium">Slot</th>
                    <th className="px-5 py-3 font-medium">Entry</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {recent.data.data.slice(0, 6).map((x: any) => (
                    <tr key={x.id} className="transition-colors hover:bg-white/[0.03]">
                      <td className="px-5 py-3.5 font-medium text-chalk">{x.vehicle?.registrationNumber}</td>
                      <td className="px-5 py-3.5 text-muted">{x.vehicle?.type}</td>
                      <td className="px-5 py-3.5">
                        {x.slot?.slotNumber} · {x.slot?.floor}F
                      </td>
                      <td className="px-5 py-3.5 text-muted">{formatDateTime(x.entryAt)}</td>
                      <td className="px-5 py-3.5">
                        <Badge variant={statusVariant(x.status)}>{x.status}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-muted">{formatDuration(x.durationMinutes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5">
              <EmptyState title="No vehicle entries yet" description="Check in a vehicle to populate this feed." />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
