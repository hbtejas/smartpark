import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Search } from "lucide-react";
import { paymentsApi } from "../lib/api";
import api from "../lib/axios";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge, Button, EmptyState, ErrorState, Input, Select, Skeleton } from "../components/ui/primitives";
import { useToast } from "../components/ui/toaster";
import { statusVariant } from "../lib/status";
import { formatCurrency, formatDateTime } from "../lib/utils";
import { useAuth } from "../context/auth";
import type { Payment } from "../types";

export default function Payments() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [method, setMethod] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const query = useQuery({
    queryKey: ["payments", search, status, method, from, to, page],
    queryFn: () =>
      paymentsApi
        .list({
          page,
          pageSize: 10,
          ...(search ? { search } : {}),
          ...(status !== "ALL" ? { status } : {}),
          ...(method !== "ALL" ? { method } : {}),
          ...(from ? { from } : {}),
          ...(to ? { to } : {}),
        })
        .then((r) => r.data),
  });

  const rows: Payment[] = query.data?.data ?? [];
  const meta = query.data?.meta;

  const exportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await api.get(`/payments/export/csv?${params.toString()}`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "payments.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast("Payment report exported");
    } catch {
      toast("Could not export payments", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Registration / reference" className="w-56 pl-9" />
        </div>
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-36">
          <option value="ALL">All statuses</option>
          {["PENDING", "PAID", "FAILED", "REFUNDED"].map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} className="w-32">
          <option value="ALL">All methods</option>
          {["CASH", "UPI", "CARD", "OTHER"].map((m) => <option key={m} value={m}>{m}</option>)}
        </Select>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
        {isAdmin && <Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" /> CSV</Button>}
      </div>

      <Card>
        <CardHeader><CardTitle>Payments</CardTitle></CardHeader>
        <CardContent className="p-0">
          {query.isLoading && <div className="space-y-2 p-5">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-9" />)}</div>}
          {query.isError && (
            <div className="p-5">
              <ErrorState
                title="Could not load payments"
                message="The payments endpoint did not respond. Check the API and try again."
                onRetry={() => query.refetch()}
              />
            </div>
          )}
          {!query.isLoading && !rows.length && <div className="p-5"><EmptyState title="No payments found" /></div>}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-elevated text-left text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-5 py-3">Payment ID</th>
                    <th className="px-5 py-3">Registration</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Method</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Reference</th>
                    <th className="px-5 py-3">Paid at</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {rows.map((p) => (
                    <tr key={p.id} className="hover:bg-surface/[0.03]">
                      <td className="px-5 py-3 font-mono text-xs">{p.id.slice(0, 8)}</td>
                      <td className="px-5 py-3">{p.session?.vehicle?.registrationNumber ?? "—"}</td>
                      <td className="px-5 py-3 font-medium">{formatCurrency(p.amount)}</td>
                      <td className="px-5 py-3">{p.method}</td>
                      <td className="px-5 py-3"><Badge variant={statusVariant(p.status)}>{p.status}</Badge></td>
                      <td className="px-5 py-3">{p.transactionRef ?? "—"}</td>
                      <td className="px-5 py-3">{formatDateTime(p.paidAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm text-muted">
              <span>Page {meta.page} of {meta.totalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                <Button size="sm" variant="secondary" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
