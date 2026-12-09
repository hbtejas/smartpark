import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { reportsApi } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button, EmptyState, ErrorState, Input, Skeleton } from "../components/ui/primitives";
import { formatCurrency, formatDateTime } from "../lib/utils";

const TABS = [
  { key: "daily", label: "Daily entries" },
  { key: "revenue", label: "Revenue" },
  { key: "occupancy", label: "Slot utilisation" },
  { key: "vehicles", label: "Vehicle types" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default function Reports() {
  const today = new Date().toISOString().slice(0, 10);
  const [tab, setTab] = useState<TabKey>("daily");
  const [date, setDate] = useState(today);
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [to, setTo] = useState(today);

  const daily = useQuery({ queryKey: ["report-daily", date], queryFn: () => reportsApi.daily(date).then((r) => r.data.data), enabled: tab === "daily" });
  const revenue = useQuery({ queryKey: ["report-revenue", from, to], queryFn: () => reportsApi.revenue(from, to).then((r) => r.data.data), enabled: tab === "revenue" });
  const occupancy = useQuery({ queryKey: ["report-occupancy"], queryFn: () => reportsApi.occupancy().then((r) => r.data.data), enabled: tab === "occupancy" });
  const vehicles = useQuery({ queryKey: ["report-vehicles"], queryFn: () => reportsApi.vehicles().then((r) => r.data.data), enabled: tab === "vehicles" });

  const revenueTotal = useMemo(
    () => (revenue.data ?? []).reduce((sum: number, r: any) => sum + Number(r.revenue ?? 0), 0),
    [revenue.data]
  );

  const downloadCsv = (rows: Record<string, unknown>[], name: string) => {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-line bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              tab === t.key
                ? "bg-lime text-black shadow-[0_10px_30px_-12px_rgba(215,255,62,0.6)]"
                : "text-muted hover:bg-white/5 hover:text-chalk"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "daily" && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Daily vehicle entries</CardTitle>
            <div className="flex items-center gap-2">
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
              <Button variant="secondary" size="sm" onClick={() => downloadCsv((daily.data ?? []).map((s: any) => ({
                registration: s.vehicle?.registrationNumber,
                type: s.vehicle?.type,
                slot: s.slot?.slotNumber,
                entryAt: s.entryAt,
                exitAt: s.exitAt,
                fee: s.totalFee,
              })), `daily-${date}.csv`)}><Download className="h-4 w-4" /> CSV</Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {daily.isLoading && <Skeleton className="m-5 h-32" />}
            {daily.isError && <div className="p-5"><ErrorState message="Could not load report." /></div>}
            {!daily.isLoading && !(daily.data ?? []).length && <div className="p-5"><EmptyState title="No entries for this date" /></div>}
            {!!(daily.data ?? []).length && (
              <Table
                head={["Registration", "Type", "Slot", "Entry", "Exit", "Fee"]}
                rows={(daily.data ?? []).map((s: any) => [
                  s.vehicle?.registrationNumber, s.vehicle?.type, s.slot?.slotNumber, formatDateTime(s.entryAt), formatDateTime(s.exitAt), formatCurrency(s.totalFee),
                ])}
              />
            )}
          </CardContent>
        </Card>
      )}

      {tab === "revenue" && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Revenue by day · total {formatCurrency(revenueTotal)}</CardTitle>
            <div className="flex items-center gap-2">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
              <Button variant="secondary" size="sm" onClick={() => downloadCsv(revenue.data ?? [], `revenue-${from}-${to}.csv`)}>
                <Download className="h-4 w-4" /> CSV
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {revenue.isLoading && <Skeleton className="m-5 h-32" />}
            {!revenue.isLoading && !(revenue.data ?? []).length && <div className="p-5"><EmptyState title="No revenue in range" /></div>}
            {!!(revenue.data ?? []).length && (
              <Table
                head={["Date", "Payments", "Revenue"]}
                rows={(revenue.data ?? []).map((r: any) => [r.date, r.count, formatCurrency(r.revenue)])}
              />
            )}
          </CardContent>
        </Card>
      )}

      {tab === "occupancy" && (
        <Card>
          <CardHeader><CardTitle>Slot utilisation</CardTitle></CardHeader>
          <CardContent className="p-0">
            {occupancy.isLoading && <Skeleton className="m-5 h-32" />}
            {!occupancy.isLoading && !(occupancy.data ?? []).length && <div className="p-5"><EmptyState title="No slot data" /></div>}
            {!!(occupancy.data ?? []).length && (
              <Table
                head={["Slot", "Floor", "Type", "Status", "Completed sessions", "Minutes occupied"]}
                rows={(occupancy.data ?? []).map((r: any) => [r.slotNumber, r.floor, r.vehicleType, r.status, r.completedSessions, r.totalMinutes])}
              />
            )}
          </CardContent>
        </Card>
      )}

      {tab === "vehicles" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Vehicles by type</CardTitle></CardHeader>
            <CardContent className="p-0">
              {!!vehicles.data?.vehicles?.length && (
                <Table head={["Type", "Count"]} rows={vehicles.data.vehicles.map((v: any) => [v.type, v.count])} />
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Sessions by status</CardTitle></CardHeader>
            <CardContent className="p-0">
              {!!vehicles.data?.sessions?.length && (
                <Table head={["Status", "Count"]} rows={vehicles.data.sessions.map((s: any) => [s.status, s.count])} />
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-elevated text-left text-xs uppercase tracking-wide text-muted">
          <tr>{head.map((h) => <th key={h} className="px-5 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-surface/[0.03]">
              {row.map((cell, j) => <td key={j} className="px-5 py-3 text-chalk/80">{cell as ReactNode}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
