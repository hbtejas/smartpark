import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Loader2, Search, Ticket } from "lucide-react";
import { sessionsApi, slotsApi, vehiclesApi } from "../lib/api";
import { apiErrorMessage } from "../lib/axios";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge, Button, Input, Label, Select } from "../components/ui/primitives";
import { Dialog } from "../components/ui/dialog";
import { PrintableReceipt } from "../components/PrintableReceipt";
import { useToast } from "../components/ui/toaster";
import { cn, formatCurrency, formatDateTime } from "../lib/utils";
import type { ParkingSession, ParkingSlot, Vehicle } from "../types";

const TYPES = ["CAR", "BIKE", "BUS", "TRUCK"] as const;
const PHONE = /^[6-9]\d{9}$/;

const normalizeReg = (value: string) => value.trim().toUpperCase().replace(/\s+/g, "");
const isValidReg = (value: string) => /^[A-Z0-9]{6,13}$/.test(normalizeReg(value).replace(/-/g, ""));

type Form = {
  registrationNumber: string;
  vehicleType: string;
  ownerName: string;
  ownerPhone: string;
  floor: string;
  slotId: string;
};

const emptyForm: Form = {
  registrationNumber: "",
  vehicleType: "CAR",
  ownerName: "",
  ownerPhone: "",
  floor: "ALL",
  slotId: "",
};

export default function VehicleEntry() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const [form, setForm] = useState<Form>(emptyForm);
  const [existing, setExisting] = useState<Vehicle | null>(null);
  const [lookedUp, setLookedUp] = useState(false);
  const [looking, setLooking] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<ParkingSession | null>(null);

  const availableQuery = useQuery({
    queryKey: ["available-slots", form.vehicleType],
    queryFn: () =>
      slotsApi.list({ status: "AVAILABLE", vehicleType: form.vehicleType, pageSize: 100 }).then((r) => r.data.data as ParkingSlot[]),
  });

  const slots = availableQuery.data ?? [];
  const floors = useMemo(() => Array.from(new Set(slots.map((s) => s.floor))).sort(), [slots]);
  const filteredSlots = form.floor === "ALL" ? slots : slots.filter((s) => s.floor === form.floor);
  const typeAvailable = slots.length;

  const errors: Partial<Record<keyof Form, string>> = {};
  if (!form.registrationNumber.trim()) errors.registrationNumber = "Registration number is required.";
  else if (!isValidReg(form.registrationNumber)) errors.registrationNumber = "Use a valid registration, e.g. KA01AB1234.";
  if (!existing) {
    if (lookedUp && !form.ownerName.trim()) errors.ownerName = "Owner name is required for a new vehicle.";
    else if (form.ownerName.trim() && form.ownerName.trim().length < 2) errors.ownerName = "Enter the owner's full name.";
    if (lookedUp && !form.ownerPhone.trim()) errors.ownerPhone = "Owner phone is required for a new vehicle.";
    else if (form.ownerPhone.trim() && !PHONE.test(form.ownerPhone.trim())) errors.ownerPhone = "Enter a 10-digit Indian mobile number.";
  }

  const patch = (next: Partial<Form>) => {
    setForm((f) => ({ ...f, ...next }));
    setSubmitError(null);
  };

  const lookup = async (): Promise<{ matched: Vehicle | null; ok: boolean }> => {
    const reg = normalizeReg(form.registrationNumber);
    setTouched(true);
    setExisting(null);
    setLookedUp(false);
    if (!reg || !isValidReg(reg)) return { matched: null, ok: false };

    setLooking(true);
    try {
      const res = await vehiclesApi.list({ search: reg, pageSize: 10 });
      const match = (res.data.data as Vehicle[]).find((v) => v.registrationNumber === reg) ?? null;
      if (match) {
        setExisting(match);
        setForm((f) => ({
          ...f,
          ownerName: match.ownerName,
          ownerPhone: match.ownerPhone,
          vehicleType: match.type,
        }));
      }
      setLookedUp(true);
      return { matched: match, ok: true };
    } catch {
      // Lookup is a convenience only; entry still validates server-side.
      setLookedUp(true);
      return { matched: null, ok: false };
    } finally {
      setLooking(false);
    }
  };

  const entry = useMutation({
    mutationFn: (matched: Vehicle | null) => {
      const reg = normalizeReg(form.registrationNumber);
      return sessionsApi.entry({
        registrationNumber: reg,
        vehicleType: form.vehicleType,
        ...(matched ? {} : { ownerName: form.ownerName.trim(), ownerPhone: form.ownerPhone.trim() }),
        ...(form.slotId ? { slotId: form.slotId } : {}),
      });
    },
    onSuccess: (res) => {
      setTicket(res.data.data as ParkingSession);
      toast("Vehicle checked in — slot assigned");
      qc.invalidateQueries({ queryKey: ["available-slots"] });
      qc.invalidateQueries({ queryKey: ["slots"] });
      qc.invalidateQueries({ queryKey: ["dash-stats"] });
      qc.invalidateQueries({ queryKey: ["active-sessions"] });
      setForm(emptyForm);
      setExisting(null);
      setLookedUp(false);
      setTouched(false);
      setSubmitError(null);
    },
    onError: (e: unknown) => {
      const message = apiErrorMessage(e, "Vehicle entry failed. Please try again.");
      setSubmitError(message);
      toast(message, "error");
    },
  });

  const submit = async () => {
    setTouched(true);
    if (!isValidReg(form.registrationNumber)) {
      setLookedUp(true);
      setSubmitError("Enter a valid registration number, for example KA01AB1234.");
      return;
    }

    // Resolve the vehicle first so an existing plate never demands owner details.
    const result = lookedUp ? { matched: existing, ok: true } : await lookup();
    if (!result.matched && result.ok) {
      if (!form.ownerName.trim() || form.ownerName.trim().length < 2) {
        setSubmitError("Owner name is required for a new vehicle.");
        return;
      }
      if (!PHONE.test(form.ownerPhone.trim())) {
        setSubmitError("Enter a valid 10-digit Indian mobile number for the owner.");
        return;
      }
    }

    setSubmitError(null);
    entry.mutate(result.matched);
  };

  const fieldError = (key: keyof Form) => touched && errors[key];

  return (
    <div className="grid gap-6 lg:grid-cols-3 animate-fade-up">
      <Card className="lg:col-span-2">
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Check in a vehicle</CardTitle>
            <p className="mt-1 text-sm text-muted">Look up the plate, confirm details, then assign a bay.</p>
          </div>
          <Badge variant="outline">{typeAvailable} {form.vehicleType.toLowerCase()} bays free</Badge>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <Label htmlFor="registration">Vehicle registration number</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="registration"
                value={form.registrationNumber}
                onChange={(e) => {
                  const value = e.target.value.toUpperCase();
                  setForm((f) => ({ ...f, registrationNumber: value }));
                  setExisting(null);
                  setLookedUp(false);
                  setSubmitError(null);
                }}
                onBlur={lookup}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    lookup();
                  }
                }}
                placeholder="KA01AB1234"
                className="pl-9 uppercase tracking-wide"
                aria-invalid={!!fieldError("registrationNumber")}
                autoComplete="off"
              />
              {looking && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-lime" />}
            </div>
            {fieldError("registrationNumber") ? (
              <p className="mt-1.5 text-xs text-red-300">{errors.registrationNumber}</p>
            ) : lookedUp && existing ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-lime">
                <CheckCircle2 className="h-3.5 w-3.5" /> Existing vehicle — {existing.ownerName} · owner details prefilled.
              </p>
            ) : lookedUp && form.registrationNumber ? (
              <p className="mt-1.5 text-xs text-muted">New vehicle — add owner details below to register it.</p>
            ) : (
              <p className="mt-1.5 text-xs text-muted">Press Enter or leave the field to look up an existing vehicle.</p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Vehicle type</Label>
              <Select value={form.vehicleType} onChange={(e) => patch({ vehicleType: e.target.value, slotId: "" })}>
                {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
            <div>
              <Label>Preferred floor (optional)</Label>
              <Select value={form.floor} onChange={(e) => patch({ floor: e.target.value, slotId: "" })}>
                <option value="ALL">Any floor</option>
                {floors.map((f) => <option key={f} value={f}>Floor {f}</option>)}
              </Select>
            </div>
          </div>

          {!existing && (
            <div className="grid gap-3 rounded-2xl border border-line bg-elevated/40 p-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted">Owner details (new vehicle)</p>
              </div>
              <div>
                <Label>Owner name</Label>
                <Input
                  value={form.ownerName}
                  onChange={(e) => patch({ ownerName: e.target.value })}
                  placeholder="Full name"
                  aria-invalid={!!fieldError("ownerName")}
                />
                {fieldError("ownerName") && <p className="mt-1.5 text-xs text-red-300">{errors.ownerName}</p>}
              </div>
              <div>
                <Label>Owner phone</Label>
                <Input
                  value={form.ownerPhone}
                  onChange={(e) => patch({ ownerPhone: e.target.value.replace(/[^\d]/g, "").slice(0, 10) })}
                  placeholder="10-digit mobile"
                  inputMode="numeric"
                  aria-invalid={!!fieldError("ownerPhone")}
                />
                {fieldError("ownerPhone") && <p className="mt-1.5 text-xs text-red-300">{errors.ownerPhone}</p>}
              </div>
            </div>
          )}

          <div>
            <Label>Assign slot (optional — auto-assigns the best bay)</Label>
            <Select value={form.slotId} onChange={(e) => patch({ slotId: e.target.value })}>
              <option value="">Auto-assign best available bay</option>
              {filteredSlots.map((s) => (
                <option key={s.id} value={s.id}>{s.slotNumber} · {s.floor}F · {s.category}</option>
              ))}
            </Select>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge variant="success">{filteredSlots.length} compatible bays</Badge>
              <Badge variant="outline">{availableQuery.isFetching ? "Refreshing…" : "Live availability"}</Badge>
            </div>
          </div>

          {submitError && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button className="w-full sm:w-auto" onClick={submit} disabled={entry.isPending}>
              {entry.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ticket className="h-4 w-4" />}
              {entry.isPending ? "Creating session…" : "Create parking session"}
            </Button>
            <p className="text-xs text-muted">Entry time is recorded by the server. A vehicle cannot have two active sessions.</p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Entry rules</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm text-muted">
            {[
              "A bay of the matching vehicle type is allocated atomically.",
              "Occupied, reserved and maintenance bays are never assigned.",
              "A conditional DB update plus a partial unique index prevents double-booking.",
              "Duplicate active sessions for one vehicle are rejected.",
            ].map((rule) => (
              <p key={rule} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime/70" />
                {rule}
              </p>
            ))}
            {!availableQuery.isLoading && !filteredSlots.length && (
              <p className="rounded-lg bg-amber-400/10 p-2.5 text-amber-200">No available bays for this type/floor right now.</p>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden bg-gradient-to-br from-surface to-elevated">
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-[0.14em] text-muted">Selected bay</p>
            <p className="mt-2 font-display text-xl font-semibold text-chalk">
              {form.slotId ? filteredSlots.find((s) => s.id === form.slotId)?.slotNumber ?? "—" : "Auto-assign"}
            </p>
            <p className="mt-1 text-sm text-muted">
              {form.slotId
                ? `Floor ${filteredSlots.find((s) => s.id === form.slotId)?.floor ?? "—"} · ${form.vehicleType}`
                : `The system will pick the first free ${form.vehicleType.toLowerCase()} bay by floor.`}
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-muted">
              <span className={cn("h-2 w-2 rounded-full", form.vehicleType ? "bg-lime" : "bg-muted")} />
              {form.vehicleType} · {form.floor === "ALL" ? "Any floor" : `Floor ${form.floor}`}
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!ticket} onClose={() => setTicket(null)} title="Parking ticket">
        {ticket && (
          <PrintableReceipt>
            <div>
              <h1 style={{ fontSize: 18 }}>SmartPark</h1>
              <p className="muted" style={{ fontSize: 12 }}>Parking entry receipt</p>
              <hr />
              <table>
                <tbody>
                  <tr><td>Session</td><td>{ticket.id.slice(0, 8)}</td></tr>
                  <tr><td>Registration</td><td>{ticket.vehicle?.registrationNumber}</td></tr>
                  <tr><td>Vehicle type</td><td>{ticket.vehicle?.type}</td></tr>
                  <tr><td>Owner</td><td>{ticket.vehicle?.ownerName}</td></tr>
                  <tr><td>Slot</td><td>{ticket.slot?.slotNumber} · Floor {ticket.slot?.floor}</td></tr>
                  <tr><td>Entry time</td><td>{formatDateTime(ticket.entryAt)}</td></tr>
                  <tr><td>Rate / hour</td><td>{formatCurrency(ticket.appliedHourlyRate)}</td></tr>
                </tbody>
              </table>
              <hr />
              <p style={{ fontSize: 12 }} className="muted">
                Please retain this ticket. Fees are calculated at exit from server timestamps.
              </p>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-lime/10 p-2 text-sm text-lime">
              <CheckCircle2 className="h-4 w-4" /> Slot {ticket.slot?.slotNumber} is now occupied.
            </div>
          </PrintableReceipt>
        )}
      </Dialog>
    </div>
  );
}
