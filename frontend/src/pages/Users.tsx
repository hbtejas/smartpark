import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, KeyRound } from "lucide-react";
import { usersApi } from "../lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge, Button, EmptyState, ErrorState, Input, Label, Select, Skeleton } from "../components/ui/primitives";
import { Dialog } from "../components/ui/dialog";
import { useToast } from "../components/ui/toaster";
import { formatDateTime } from "../lib/utils";
import type { User } from "../types";

const empty = { name: "", email: "", password: "", role: "STAFF" };

export default function Users() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(empty);
  const [pwFor, setPwFor] = useState<User | null>(null);
  const [newPw, setNewPw] = useState("");

  const query = useQuery({ queryKey: ["users"], queryFn: () => usersApi.list({ pageSize: 100 }).then((r) => r.data.data as User[]) });

  const create = useMutation({
    mutationFn: () => usersApi.create(form),
    onSuccess: () => {
      toast("User account created");
      setCreating(false);
      setForm(empty);
      qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not create user", "error"),
  });

  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: unknown }) => usersApi.update(id, body),
    onSuccess: () => {
      toast("User updated");
      qc.invalidateQueries({ queryKey: ["users"] });
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not update user", "error"),
  });

  const reset = useMutation({
    mutationFn: () => usersApi.resetPassword(pwFor!.id, newPw),
    onSuccess: () => {
      toast("Password reset");
      setPwFor(null);
      setNewPw("");
    },
    onError: (e: any) => toast(e?.response?.data?.error?.message ?? "Could not reset password", "error"),
  });

  const rows = query.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Add user</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Staff accounts</CardTitle></CardHeader>
        <CardContent className="p-0">
          {query.isLoading && <div className="space-y-2 p-5">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>}
          {query.isError && (
            <div className="p-5">
              <ErrorState
                title="Could not load users"
                message="The users endpoint did not respond. Check the API and try again."
                onRetry={() => query.refetch()}
              />
            </div>
          )}
          {!query.isLoading && !query.isError && !rows.length && <div className="p-5"><EmptyState title="No users" /></div>}
          {rows.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-elevated text-left text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Last login</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {rows.map((u) => (
                    <tr key={u.id} className="hover:bg-surface/[0.03]">
                      <td className="px-5 py-3 font-medium text-chalk">{u.name}</td>
                      <td className="px-5 py-3">{u.email}</td>
                      <td className="px-5 py-3">
                        <Select
                          value={u.role}
                          onChange={(e) => update.mutate({ id: u.id, body: { role: e.target.value } })}
                          className="w-28 py-1"
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="STAFF">STAFF</option>
                        </Select>
                      </td>
                      <td className="px-5 py-3"><Badge variant={u.isActive ? "success" : "muted"}>{u.isActive ? "ACTIVE" : "INACTIVE"}</Badge></td>
                      <td className="px-5 py-3">{formatDateTime(u.lastLoginAt)}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" onClick={() => update.mutate({ id: u.id, body: { isActive: !u.isActive } })}>
                            {u.isActive ? "Deactivate" : "Activate"}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setPwFor(u)}><KeyRound className="h-4 w-4" /></Button>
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

      <Dialog open={creating} onClose={() => setCreating(false)} title="Create user" footer={
        <>
          <Button variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
          <Button onClick={() => create.mutate()} disabled={create.isPending}>{create.isPending ? "Creating…" : "Create"}</Button>
        </>
      }>
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>Password</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 6 characters" /></div>
          <div>
            <Label>Role</Label>
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="STAFF">STAFF</option>
              <option value="ADMIN">ADMIN</option>
            </Select>
          </div>
        </div>
      </Dialog>

      <Dialog open={!!pwFor} onClose={() => setPwFor(null)} title={`Reset password · ${pwFor?.name ?? ""}`} footer={
        <>
          <Button variant="secondary" onClick={() => setPwFor(null)}>Cancel</Button>
          <Button onClick={() => reset.mutate()} disabled={reset.isPending || newPw.length < 6}>Reset</Button>
        </>
      }>
        <Label>New password</Label>
        <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="At least 6 characters" />
      </Dialog>
    </div>
  );
}
