import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Loader2, Search, AlertTriangle } from "lucide-react";
import { sessionsApi } from "../lib/api";
import { apiErrorMessage } from "../lib/axios";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge, Button, EmptyState, ErrorState, Input, Label, Select, Skeleton } from "../components/ui/primitives";
import { Dialog } from "../components/ui/dialog";
import { PrintableReceipt } from "../components/PrintableReceipt";
import { useToast } from "../components/ui/toaster";
import { formatCurrency, formatDateTime, formatDuration } from "../lib/utils";
import type { ParkingSession } from "../types";

export default function VehicleExit() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ParkingSession | null>(null);
  const [method, setMethod] = useState("CASH");
  const [ref, setRef] = useState("");
  const [receipt, setReceipt] = useState<{ session: ParkingSession; payment: any } | null>(null);
  const [exitError, setExitError] = useState<string | null>(null);

  const activeQuery = useQuery({
    queryKey: ["active-sessions"],
    refetchInterval: 20000,
    refetchIntervalInBackground: false,
    queryFn: () => sessionsApi.active().then((r) => r.data.data as ParkingSession[]),
  });

  const previewQuery = useQuery({
    queryKey: ["exit-preview", selected?.id],
    queryFn: () => sessionsApi.preview(selected!.id).then((r) => r.data.data),
    enabled: !!selected,
    refetchInterval: 30_000,
  });

  const exit = useMutation({
    mutationFn: () => sessionsApi.exit(selected!.id, { paymentMethod: method, ...(ref ? { transactionRef: ref } : {}) }),
    onSuccess: (res) => {
      setReceipt(res.data.data);
      setSelected(null);
      setExitError(null);
      toast("Vehicle checked out and slot released");
      qc.invalidateQueries({ queryKey: ["active-sessions"] });
      qc.invalidateQueries({ queryKey: ["dash-stats"] });
      qc.invalidateQueries({ queryKey: ["slots"] });
      qc.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (e: unknown) => {
      const message = apiErrorMessage(e, "Check-out failed. Please try again.");
      setExitError(message);
      toast(message, "error");
    },
  });

  const rows = (activeQuery.data ?? []).filter((s) =>
    search ? s.vehicle?.registrationNumber.includes(search.toUpperCase()) : true
  );

  return (
    <div className="grid gap-6 lg:grid-cols-3 animate-fade-up">
      <Card className="lg:col-span-2">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Active parking sessions</CardTitle>
            <p className="mt-1 text-sm text-muted">Pick a vehicle to preview the bill and check it out.</p>
          </div>
          <Badge variant={rows.length ? "danger" : "muted"}>{rows.length} active</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search registration number" className="pl-9" />
          </div>
          {activeQuery.isLoading && (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
          )}
          {activeQuery.isError && (
            <ErrorState
              title="Could not load active sessions"
              message={apiErrorMessage(activeQuery.error, "The sessions endpoint did not respond. Check the API and try again.")}
              onRetry={() => activeQuery.refetch()}
            />
          )}
          {!activeQuery.isLoading && !activeQuery.isError && !rows.length && (
            <EmptyState title="No active sessions" description="Checked-in vehicles appear here." />
          )}
          <div className="space-y-2">
            {rows.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setSelected(s);
                  setExitError(null);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-line p-3.5 text-left transition hover:-translate-y-0.5 hover:border-lime/40 hover:bg-lime/5"
              >
                <div className="min-w-0">
                  <p className="font-display font-medium text-chalk">{s.vehicle?.registrationNumber}</p>
                  <p className="truncate text-xs text-muted">
                    {s.vehicle?.type} · Slot {s.slot?.slotNumber} · In {formatDateTime(s.entryAt)}
                  </p>
                </div>
                <Badge variant="danger">ACTIVE</Badge>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Billing rules</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm text-muted">
          {[
            "Duration is computed from server-side entry and exit timestamps.",
            "The grace period is free; the configured rounding policy then applies.",
            "Minimum charges and optional daily caps use decimal-safe math.",
            "Exit, payment and slot release happen in one transaction.",
          ].map((rule) => (
            <p key={rule} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime/70" />
              {rule}
            </p>
          ))}
        </CardContent>
      </Card>

      <Dialog
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Vehicle exit"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
            <Button onClick={() => exit.mutate()} disabled={exit.isPending}>
              {exit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              Confirm & record payment
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-elevated p-4 text-sm">
              <div className="flex justify-between"><span className="text-muted">Registration</span><span className="font-medium">{selected.vehicle?.registrationNumber}</span></div>
              <div className="flex justify-between"><span className="text-muted">Slot</span><span>{selected.slot?.slotNumber} · {selected.slot?.floor}F</span></div>
              <div className="flex justify-between"><span className="text-muted">Entry</span><span>{formatDateTime(selected.entryAt)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Duration</span><span>{formatDuration(previewQuery.data?.durationMinutes)}</span></div>
              <div className="mt-2 flex justify-between border-t border-line pt-2 text-base"><span className="font-medium">Amount due</span><span className="font-display font-semibold text-lime">{formatCurrency(previewQuery.data?.fee)}</span></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Payment method</Label>
                <Select value={method} onChange={(e) => setMethod(e.target.value)}>
                  {["CASH", "UPI", "CARD", "OTHER"].map((m) => <option key={m} value={m}>{m}</option>)}
                </Select>
              </div>
              <div>
                <Label>Transaction reference (optional)</Label>
                <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="UPI/Card ref" />
              </div>
            </div>
            {previewQuery.isError && (
              <p className="text-xs text-amber-300">Could not preview the fee; the server will calculate it at exit.</p>
            )}
            {exitError && (
              <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                <span>{exitError}</span>
              </div>
            )}
            <p className="text-xs text-muted">Payments are recorded manually. No online gateway is integrated.</p>
          </div>
        )}
      </Dialog>

      <Dialog open={!!receipt} onClose={() => setReceipt(null)} title="Exit receipt">
        {receipt && (
          <PrintableReceipt>
            <div>
              <h1 style={{ fontSize: 18 }}>SmartPark</h1>
              <p className="muted" style={{ fontSize: 12 }}>Parking exit receipt</p>
              <hr />
              <table>
                <tbody>
                  <tr><td>Registration</td><td>{receipt.session.vehicle?.registrationNumber}</td></tr>
                  <tr><td>Slot</td><td>{receipt.session.slot?.slotNumber}</td></tr>
                  <tr><td>Entry</td><td>{formatDateTime(receipt.session.entryAt)}</td></tr>
                  <tr><td>Exit</td><td>{formatDateTime(receipt.session.exitAt)}</td></tr>
                  <tr><td>Duration</td><td>{formatDuration(receipt.session.durationMinutes)}</td></tr>
                  <tr><td>Applied rate</td><td>{formatCurrency(receipt.session.appliedHourlyRate)}/hr</td></tr>
                  <tr><td>Payment</td><td>{receipt.payment?.method} · {receipt.payment?.status}</td></tr>
                </tbody>
              </table>
              <hr />
              <table>
                <tbody>
                  <tr className="total"><td>Total paid</td><td>{formatCurrency(receipt.payment?.amount)}</td></tr>
                </tbody>
              </table>
            </div>
          </PrintableReceipt>
        )}
      </Dialog>
    </div>
  );
}

