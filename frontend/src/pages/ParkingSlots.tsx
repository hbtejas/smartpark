import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, ParkingSquare } from "lucide-react";
import { slotsApi } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge, Button, EmptyState, ErrorState, Input, Label, Select, Skeleton } from "../components/ui/primitives";
import { ConfirmDialog, Dialog } from "../components/ui/dialog";
import { useToast } from "../components/ui/toaster";
import { useAuth } from "../context/auth";
import { cn } from "../lib/utils";
import { statusDot, statusVariant } from "../lib/status";
import type { ParkingSlot } from "../types";

const VEHICLE_TYPES = ["CAR", "BIKE", "BUS", "TRUCK"] as const;
const STATUSES = ["AVAILABLE", "OCCUPIED", "RESERVED", "MAINTENANCE"] as const;

const emptyForm = { slotNumber: "", floor: "", category: "Standard", vehicleType: "CAR", status: "AVAILABLE" };

export default function ParkingSlots() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [floor, setFloor] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [selected, setSelected] = useState<ParkingSlot | null>(null);
  const [editing, setEditing] = useState<ParkingSlot | "new" | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<ParkingSlot | null>(null);

  const slotsQuery = useQuery({
    queryKey: ["slots", floor, status, type],
    refetchInterval: 20000,
    refetchIntervalInBackground: false,
    queryFn: () =>
      slotsApi
        .list({
          pageSize: 200,
          ...(floor !== "ALL" ? { floor } : {}),
          ...(status !== "ALL" ? { status } : {}),
          ...(type !== "ALL" ? { vehicleType: type } : {}),
        })
        .then((r) => r.data.data as ParkingSlot[]),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["slots"] });

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = { ...form };
      return editing === "new" ? slotsApi.create(body) : slotsApi.update((editing as ParkingSlot).id, body);
    },
    onSuccess: () => {
      toast(editing === "new" ? "Parking slot created" : "Parking slot updated");
      setEditing(null);
      invalidate();
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not save slot", "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => slotsApi.remove(id),
    onSuccess: () => {
      toast("Parking slot deleted");
      setSelected(null);
      invalidate();
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not delete slot", "error"),
  });

  const slots = slotsQuery.data ?? [];
  const floors = useMemo(() => Array.from(new Set(slots.map((s) => s.floor))).sort(), [slots]);
  const grouped = useMemo(() => {
    const map: Record<string, ParkingSlot[]> = {};
    for (const s of slots) (map[s.floor] ??= []).push(s);
    return map;
  }, [slots]);

  const openCreate = () => {
    setForm(emptyForm);
    setEditing("new");
  };
  const openEdit = (slot: ParkingSlot) => {
    setForm({
      slotNumber: slot.slotNumber,
      floor: slot.floor,
      category: slot.category,
      vehicleType: slot.vehicleType,
      status: slot.status,
    });
    setEditing(slot);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Select value={floor} onChange={(e) => setFloor(e.target.value)} className="w-32">
            <option value="ALL">All floors</option>
            {floors.map((f) => <option key={f} value={f}>Floor {f}</option>)}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
            <option value="ALL">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select value={type} onChange={(e) => setType(e.target.value)} className="w-36">
            <option value="ALL">All types</option>
            {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
        </div>
        {isAdmin && (
          <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add slot</Button>
        )}
      </div>

      {slotsQuery.isLoading && <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-6">{Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>}
      {slotsQuery.isError && (
        <ErrorState
          title="Could not load parking slots"
          message="The slot endpoint did not respond. Check the API and try again."
          onRetry={() => slotsQuery.refetch()}
        />
      )}
      {!slotsQuery.isLoading && !slots.length && <EmptyState title="No slots found" description="Adjust filters or add a parking slot." />}

      {floors.map((f) => (
        <Card key={f}>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Floor {f}</CardTitle>
            <span className="text-xs text-muted">{grouped[f].length} slots</span>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {grouped[f].map((slot) => (
                <button
                  key={slot.id}
                  onClick={() => setSelected(slot)}
                  className={cn(
                    "rounded-xl border p-3 text-left transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-lime",
                    slot.status === "AVAILABLE" && "border-lime/30 bg-lime/10",
                    slot.status === "OCCUPIED" && "border-red-500/30 bg-red-500/10",
                    slot.status === "RESERVED" && "border-amber-400/30 bg-amber-400/10",
                    slot.status === "MAINTENANCE" && "border-line bg-elevated"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-chalk">{slot.slotNumber}</span>
                    <span className={statusDot(slot.status)} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{slot.vehicleType} · {slot.category}</p>
                  <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-muted">{slot.status}</p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      <Dialog open={!!selected} onClose={() => setSelected(null)} title={`Slot ${selected?.slotNumber ?? ""}`} footer={
        isAdmin && selected ? (
          <>
            <Button variant="secondary" onClick={() => { openEdit(selected); setSelected(null); }}>
              <Pencil className="h-4 w-4" /> Edit
            </Button>
            <Button
              variant="danger"
              onClick={() => setDeleteTarget(selected)}
            >
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </>
        ) : null
      }>
        {selected && (
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Slot number</dt><dd className="font-medium">{selected.slotNumber}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Floor</dt><dd>{selected.floor}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Category</dt><dd>{selected.category}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Vehicle type</dt><dd>{selected.vehicleType}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Status</dt><dd><Badge variant={statusVariant(selected.status)}>{selected.status}</Badge></dd></div>
          </dl>
        )}
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
          setDeleteTarget(null);
          setSelected(null);
        }}
        title="Delete parking slot"
        message={`Delete slot ${deleteTarget?.slotNumber ?? ""}? This cannot be undone. Slots with parking history cannot be deleted because they are referenced by billing records.`}
        loading={deleteMutation.isPending}
      />

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Add parking slot" : "Edit parking slot"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Slot number</Label>
              <Input value={form.slotNumber} onChange={(e) => setForm({ ...form, slotNumber: e.target.value })} placeholder="G01" />
            </div>
            <div>
              <Label>Floor</Label>
              <Input value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} placeholder="G" />
            </div>
          </div>
          <div>
            <Label>Category</Label>
            <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Vehicle type</Label>
              <Select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>
                {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
          </div>
          <p className="text-xs text-muted"><ParkingSquare className="mr-1 inline h-3 w-3" /> Occupied slots cannot be deleted or reassigned to another vehicle.</p>
        </div>
      </Dialog>
    </div>
  );
}
