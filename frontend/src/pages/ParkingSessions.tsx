import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, History } from "lucide-react";
import { sessionsApi } from "../lib/api";
import { apiErrorMessage } from "../lib/axios";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge, Button, EmptyState, ErrorState, Input, Select, Skeleton } from "../components/ui/primitives";
import { Dialog } from "../components/ui/dialog";
import { statusVariant } from "../lib/status";
import { formatCurrency, formatDateTime, formatDuration } from "../lib/utils";
import type { ParkingSession } from "../types";

export default function ParkingSessions() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<ParkingSession | null>(null);

  const query = useQuery({
    queryKey: ["sessions", search, status, page],
    refetchInterval: 20000,
    refetchIntervalInBackground: false,
    queryFn: () =>
      sessionsApi
        .list({
          page,
          pageSize: 10,
          ...(search ? { search } : {}),
          ...(status !== "ALL" ? { status } : {}),
        })
        .then((r) => r.data),
  });

  const rows: ParkingSession[] = query.data?.data ?? [];
  const meta = query.data?.meta;
  const activeCount = rows.filter((s) => s.status === "ACTIVE").length;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-muted">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime/70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lime" />
            </span>
            Live · refreshes every 20s
          </p>
          <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-chalk md:text-3xl">Parking sessions</h1>
          <p className="mt-1 text-sm text-muted">Every check-in and check-out, with billing snapshots and payments.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline">{meta?.total ?? 0} sessions</Badge>
          {!!activeCount && <Badge variant="danger">{activeCount} active on this page</Badge>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search registration"
            className="w-56 pl-9"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="w-40"
        >
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="COMPLETED">Completed</option>
        </Select>
        {query.isFetching && !query.isLoading && <span className="text-xs text-muted">Refreshing…</span>}
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Session history</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
            Refresh
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {query.isLoading && (
            <div className="space-y-2 p-5">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9" />)}
            </div>
          )}
          {query.isError && (
            <div className="p-5">
              <ErrorState
                title="Could not load parking sessions"
                message={apiErrorMessage(query.error, "The sessions endpoint did not respond. Check the API and try again.")}
                onRetry={() => query.refetch()}
              />
            </div>
          )}
          {!query.isLoading && !query.isError && !rows.length && (
            <div className="p-5">
              <EmptyState
                icon={History}
                title="No sessions found"
                description={search || status !== "ALL" ? "Try clearing the filters." : "Check in a vehicle to create the first session."}
              />
            </div>
          )}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-elevated/60 text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                  <tr>
                    <th className="px-5 py-3 font-medium">Registration</th>
                    <th className="px-5 py-3 font-medium">Slot</th>
                    <th className="px-5 py-3 font-medium">Entry</th>
                    <th className="px-5 py-3 font-medium">Exit</th>
                    <th className="px-5 py-3 font-medium">Duration</th>
                    <th className="px-5 py-3 font-medium">Fee</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {rows.map((s) => (
                    <tr
                      key={s.id}
                      className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                      onClick={() => setDetail(s)}
                    >
                      <td className="px-5 py-3.5 font-medium text-chalk">{s.vehicle?.registrationNumber}</td>
                      <td className="px-5 py-3.5 text-muted">{s.slot?.slotNumber} · {s.slot?.floor}F</td>
                      <td className="px-5 py-3.5 text-muted">{formatDateTime(s.entryAt)}</td>
                      <td className="px-5 py-3.5 text-muted">{formatDateTime(s.exitAt)}</td>
                      <td className="px-5 py-3.5 text-muted">{formatDuration(s.durationMinutes)}</td>
                      <td className="px-5 py-3.5 font-medium">{s.totalFee ? formatCurrency(s.totalFee) : "—"}</td>
                      <td className="px-5 py-3.5"><Badge variant={statusVariant(s.status)}>{s.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-muted">
              <span>Page {meta.page} of {meta.totalPages} · {meta.total} sessions</span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                <Button size="sm" variant="secondary" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!detail} onClose={() => setDetail(null)} title="Session details" size="lg">
        {detail && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-elevated p-4 text-sm">
              <p className="mb-2 font-medium text-chalk/80">Vehicle</p>
              <p className="font-display text-lg font-semibold text-chalk">{detail.vehicle?.registrationNumber}</p>
              <p className="text-muted">{detail.vehicle?.type} · {detail.vehicle?.ownerName}</p>
              <p className="text-muted">{detail.vehicle?.ownerPhone}</p>
            </div>
            <div className="rounded-xl border border-line bg-elevated p-4 text-sm">
              <p className="mb-2 font-medium text-chalk/80">Slot</p>
              <p className="font-display text-lg font-semibold text-chalk">{detail.slot?.slotNumber} · Floor {detail.slot?.floor}</p>
              <p className="text-muted">{detail.slot?.category}</p>
              <Badge variant={statusVariant(detail.status)}>{detail.status}</Badge>
            </div>
            <div className="rounded-xl border border-line bg-elevated p-4 text-sm">
              <p className="mb-2 font-medium text-chalk/80">Timing</p>
              <p className="text-muted">Entry: {formatDateTime(detail.entryAt)}</p>
              <p className="text-muted">Exit: {formatDateTime(detail.exitAt)}</p>
              <p className="text-muted">Duration: {formatDuration(detail.durationMinutes)}</p>
            </div>
            <div className="rounded-xl border border-line bg-elevated p-4 text-sm">
              <p className="mb-2 font-medium text-chalk/80">Billing snapshot</p>
              <p className="text-muted">Applied rate: {formatCurrency(detail.appliedHourlyRate)}/hr</p>
              <p className="text-muted">Minimum charge: {formatCurrency(detail.minimumCharge)}</p>
              <p className="mt-1 font-display text-lg font-semibold text-lime">
                {detail.totalFee ? formatCurrency(detail.totalFee) : "—"}
              </p>
              {detail.payment && (
                <p className="mt-1 text-xs text-muted">Payment: {detail.payment.status} · {detail.payment.method}</p>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
