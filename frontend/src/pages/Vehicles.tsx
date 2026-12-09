import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, History, Search } from "lucide-react";
import { vehiclesApi } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button, EmptyState, ErrorState, Input, Label, Select, Skeleton } from "../components/ui/primitives";
import { ConfirmDialog, Dialog } from "../components/ui/dialog";
import { useToast } from "../components/ui/toaster";
import { useAuth } from "../context/auth";
import { formatCurrency, formatDateTime } from "../lib/utils";
import type { ParkingSession, Vehicle } from "../types";

const TYPES = ["CAR", "BIKE", "BUS", "TRUCK"] as const;
const empty = { registrationNumber: "", type: "CAR", ownerName: "", ownerPhone: "", description: "" };

export default function Vehicles() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [type, setType] = useState("ALL");
  const [editing, setEditing] = useState<Vehicle | "new" | null>(null);
  const [form, setForm] = useState(empty);
  const [historyFor, setHistoryFor] = useState<Vehicle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);

  const listQuery = useQuery({
    queryKey: ["vehicles", search, type],
    queryFn: () =>
      vehiclesApi
        .list({ pageSize: 100, ...(search ? { search } : {}), ...(type !== "ALL" ? { type } : {}) })
        .then((r) => r.data.data as Vehicle[]),
  });

  const historyQuery = useQuery({
    queryKey: ["vehicle-history", historyFor?.id],
    queryFn: () => vehiclesApi.history(historyFor!.id).then((r) => r.data.data as ParkingSession[]),
    enabled: !!historyFor,
  });

  const save = useMutation({
    mutationFn: () => (editing === "new" ? vehiclesApi.create(form) : vehiclesApi.update((editing as Vehicle).id, form)),
    onSuccess: () => {
      toast(editing === "new" ? "Vehicle registered" : "Vehicle updated");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["vehicles"] });
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not save vehicle", "error"),
  });

  const remove = useMutation({
    mutationFn: (id: string) => vehiclesApi.remove(id),
    onSuccess: () => {
      toast("Vehicle deleted");
      qc.invalidateQueries({ queryKey: ["vehicles"] });
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not delete vehicle", "error"),
  });

  const openEdit = (v: Vehicle) => {
    setForm({
      registrationNumber: v.registrationNumber,
      type: v.type,
      ownerName: v.ownerName,
      ownerPhone: v.ownerPhone,
      description: v.description ?? "",
    });
    setEditing(v);
  };

  const rows = listQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search registration" className="w-56 pl-9" />
          </div>
          <Select value={type} onChange={(e) => setType(e.target.value)} className="w-36">
            <option value="ALL">All types</option>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
        </div>
        {isAdmin && (
          <Button onClick={() => { setForm(empty); setEditing("new"); }}>
            <Plus className="h-4 w-4" /> Register vehicle
          </Button>
        )}
      </div>

      <Card>
        <CardHeader><CardTitle>Vehicles</CardTitle></CardHeader>
        <CardContent className="p-0">
          {listQuery.isLoading && <div className="space-y-2 p-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>}
          {listQuery.isError && (
            <div className="p-5">
              <ErrorState
                title="Could not load vehicles"
                message="The vehicles endpoint did not respond. Check the API and try again."
                onRetry={() => listQuery.refetch()}
              />
            </div>
          )}
          {!listQuery.isLoading && !rows.length && <div className="p-5"><EmptyState title="No vehicles found" description="Register a vehicle to get started." /></div>}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-elevated text-left text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-5 py-3">Registration</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Owner</th>
                    <th className="px-5 py-3">Phone</th>
                    <th className="px-5 py-3">Registered</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {rows.map((v) => (
                    <tr key={v.id} className="hover:bg-surface/[0.03]">
                      <td className="px-5 py-3 font-medium text-chalk">{v.registrationNumber}</td>
                      <td className="px-5 py-3">{v.type}</td>
                      <td className="px-5 py-3">{v.ownerName}</td>
                      <td className="px-5 py-3">{v.ownerPhone}</td>
                      <td className="px-5 py-3">{formatDateTime(v.createdAt)}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setHistoryFor(v)}><History className="h-4 w-4" /></Button>
                          {isAdmin && (
                            <>
                              <Button size="sm" variant="ghost" onClick={() => openEdit(v)}><Pencil className="h-4 w-4" /></Button>
                              <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(v)}>
                                <Trash2 className="h-4 w-4 text-red-400" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Delete vehicle"
        message={`Delete ${deleteTarget?.registrationNumber ?? "this vehicle"}? Vehicles with parking history cannot be deleted, since their billing records must be kept.`}
        loading={remove.isPending}
      />

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Register vehicle" : "Edit vehicle"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <Label>Registration number</Label>
            <Input value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} placeholder="KA01AB1234" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Type</Label>
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
            <div>
              <Label>Owner phone</Label>
              <Input value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} placeholder="9876543210" />
            </div>
          </div>
          <div>
            <Label>Owner name</Label>
            <Input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} />
          </div>
          <div>
            <Label>Description</Label>
            <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Silver sedan" />
          </div>
        </div>
      </Dialog>

      <Dialog open={!!historyFor} onClose={() => setHistoryFor(null)} title={`History · ${historyFor?.registrationNumber ?? ""}`} size="lg">
        {historyQuery.isLoading && <Skeleton className="h-32" />}
        {historyQuery.data && !historyQuery.data.length && <EmptyState title="No completed sessions" />}
        {!!historyQuery.data?.length && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-elevated text-left text-xs uppercase text-muted">
                <tr>
                  <th className="px-3 py-2">Slot</th>
                  <th className="px-3 py-2">Entry</th>
                  <th className="px-3 py-2">Exit</th>
                  <th className="px-3 py-2">Fee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {historyQuery.data.map((s) => (
                  <tr key={s.id}>
                    <td className="px-3 py-2">{s.slot?.slotNumber}</td>
                    <td className="px-3 py-2">{formatDateTime(s.entryAt)}</td>
                    <td className="px-3 py-2">{formatDateTime(s.exitAt)}</td>
                    <td className="px-3 py-2">{formatCurrency(s.totalFee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Dialog>
    </div>
  );
}
