import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { settingsApi, ratesApi } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button, Input, Label, Skeleton } from "../components/ui/primitives";
import { useToast } from "../components/ui/toaster";
import { formatCurrency } from "../lib/utils";
import type { ParkingRate } from "../types";

export default function Settings() {
  const { toast } = useToast();
  const qc = useQueryClient();

  const settingsQuery = useQuery({ queryKey: ["settings"], queryFn: () => settingsApi.get().then((r) => r.data.data) });
  const ratesQuery = useQuery({ queryKey: ["rates"], queryFn: () => ratesApi.list().then((r) => r.data.data as ParkingRate[]) });

  const [form, setForm] = useState<any>(null);
  useEffect(() => {
    if (settingsQuery.data) setForm(settingsQuery.data);
  }, [settingsQuery.data]);

  const saveSettings = useMutation({
    mutationFn: () =>
      settingsApi.update({
        lotName: form.lotName,
        address: form.address,
        contactEmail: form.contactEmail,
        contactPhone: form.contactPhone,
        totalFloors: Number(form.totalFloors),
        currency: form.currency,
        timezone: form.timezone,
        receiptFooter: form.receiptFooter,
        gracePeriodMinutes: Number(form.gracePeriodMinutes),
      }),
    onSuccess: () => {
      toast("Settings saved");
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not save settings", "error"),
  });

  const saveRate = useMutation({
    mutationFn: ({ id, body }: { id: string; body: unknown }) => ratesApi.update(id, body),
    onSuccess: () => {
      toast("Parking rate updated");
      qc.invalidateQueries({ queryKey: ["rates"] });
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not update rate", "error"),
  });

  if (settingsQuery.isLoading || !form) return <Skeleton className="h-64" />;

  const setRateField = (id: string, patch: Record<string, unknown>) => saveRate.mutate({ id, body: patch });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Parking lot settings</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div><Label>Lot name</Label><Input value={form.lotName ?? ""} onChange={(e) => setForm({ ...form, lotName: e.target.value })} /></div>
          <div><Label>Contact phone</Label><Input value={form.contactPhone ?? ""} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Address</Label><Input value={form.address ?? ""} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><Label>Contact email</Label><Input value={form.contactEmail ?? ""} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></div>
          <div><Label>Total floors</Label><Input type="number" value={form.totalFloors ?? 1} onChange={(e) => setForm({ ...form, totalFloors: e.target.value })} /></div>
          <div><Label>Currency</Label><Input value={form.currency ?? "INR"} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></div>
          <div><Label>Timezone</Label><Input value={form.timezone ?? "Asia/Kolkata"} onChange={(e) => setForm({ ...form, timezone: e.target.value })} /></div>
          <div><Label>Grace period (minutes)</Label><Input type="number" value={form.gracePeriodMinutes ?? 0} onChange={(e) => setForm({ ...form, gracePeriodMinutes: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Receipt footer</Label><Input value={form.receiptFooter ?? ""} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} /></div>
          <div className="sm:col-span-2">
            <Button onClick={() => saveSettings.mutate()} disabled={saveSettings.isPending}>
              {saveSettings.isPending ? "Saving…" : "Save settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Parking rates</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-elevated text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3">Vehicle</th>
                  <th className="px-5 py-3">Hourly rate</th>
                  <th className="px-5 py-3">Minimum charge</th>
                  <th className="px-5 py-3">Grace (min)</th>
                  <th className="px-5 py-3">Max daily</th>
                  <th className="px-5 py-3">Rounding</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {(ratesQuery.data ?? []).map((r) => <RateRow key={r.id} rate={r} onSave={(patch) => setRateField(r.id, patch)} saving={saveRate.isPending} />)}
              </tbody>
            </table>
          </div>
          <p className="px-5 py-3 text-xs text-muted">
            Existing sessions keep the rate snapshot captured at entry, so future rate changes never alter historical bills. Values are stored as PostgreSQL decimals; current rate for Cars: {formatCurrency(ratesQuery.data?.find((r) => r.vehicleType === "CAR")?.hourlyRate ?? 0)}/hr.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function RateRow({ rate, onSave, saving }: { rate: ParkingRate; onSave: (patch: Record<string, unknown>) => void; saving: boolean }) {
  const [hourly, setHourly] = useState(rate.hourlyRate);
  const [minimum, setMinimum] = useState(rate.minimumCharge);
  const [grace, setGrace] = useState(rate.gracePeriodMinutes);
  const [maxDaily, setMaxDaily] = useState(rate.maxDailyCharge ?? "");
  const [policy, setPolicy] = useState(rate.roundingPolicy);

  return (
    <tr>
      <td className="px-5 py-3 font-medium">{rate.vehicleType}</td>
      <td className="px-5 py-3"><Input value={hourly} onChange={(e) => setHourly(e.target.value)} className="w-24" /></td>
      <td className="px-5 py-3"><Input value={minimum} onChange={(e) => setMinimum(e.target.value)} className="w-24" /></td>
      <td className="px-5 py-3"><Input type="number" value={grace} onChange={(e) => setGrace(Number(e.target.value))} className="w-20" /></td>
      <td className="px-5 py-3"><Input value={String(maxDaily)} onChange={(e) => setMaxDaily(e.target.value)} className="w-24" placeholder="none" /></td>
      <td className="px-5 py-3">
        <select value={policy} onChange={(e) => setPolicy(e.target.value as ParkingRate["roundingPolicy"])} className="rounded border border-line p-1.5 text-sm">
          <option value="CEIL_TO_HOUR">Ceil to hour</option>
          <option value="PER_MINUTE">Per minute</option>
        </select>
      </td>
      <td className="px-5 py-3 text-right">
        <Button
          size="sm"
          variant="secondary"
          disabled={saving}
          onClick={() =>
            onSave({
              hourlyRate: Number(hourly),
              minimumCharge: Number(minimum),
              gracePeriodMinutes: Number(grace),
              maxDailyCharge: maxDaily === "" ? null : Number(maxDaily),
              roundingPolicy: policy,
            })
          }
        >
          Save
        </Button>
      </td>
    </tr>
  );
}
