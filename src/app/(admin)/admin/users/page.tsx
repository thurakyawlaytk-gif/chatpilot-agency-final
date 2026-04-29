"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { SectionHeader } from "@/components/layout/page";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EmptyState, LoadingState, StatCard } from "@/components/ui/state";
import { Table, TBody, THead } from "@/components/ui/table";

type UserRow = {
  id: string;
  name: string;
  businessName: string;
  email: string;
  phone: string;
  username: string;
  plan: "bizpilot" | "founderpilot";
  status: "active" | "expired" | "suspended";
  subscriptionStart: string;
  subscriptionEnd: string;
  createdAt: string;
  notes: string;
};

type NewUserForm = {
  name: string;
  businessName: string;
  email: string;
  phone: string;
  username: string;
  password: string;
  plan: "bizpilot" | "founderpilot";
  status: "active" | "expired" | "suspended";
  subscriptionStart: string;
  subscriptionEnd: string;
  notes: string;
};

const initialForm: NewUserForm = {
  name: "",
  businessName: "",
  email: "",
  phone: "",
  username: "",
  password: "",
  plan: "bizpilot",
  status: "active",
  subscriptionStart: new Date().toISOString().slice(0, 10),
  subscriptionEnd: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10),
  notes: "",
};

function randomPassword() {
  return `PH-${Math.random().toString(36).slice(2, 7)}${Math.random().toString(36).slice(2, 7)}`;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState<NewUserForm>(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [createdCredential, setCreatedCredential] = useState<{ username: string; password: string } | null>(null);

  const hasUsers = useMemo(() => users.length > 0, [users.length]);
  const stats = useMemo(
    () => ({
      total: users.length,
      biz: users.filter((u) => u.plan === "bizpilot").length,
      founder: users.filter((u) => u.plan === "founderpilot").length,
      active: users.filter((u) => u.status === "active").length,
    }),
    [users],
  );

  async function fetchUsers() {
    const res = await fetch("/api/admin/users");
    const data = await res.json();
    if (res.ok) {
      setUsers(data.users || []);
      setLoaded(true);
    } else {
      setError(data.error || "Failed to load users");
    }
  }

  useEffect(() => {
    void fetchUsers();
  }, []);

  function onGenerateUsername() {
    const base = form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".");
    const suffix = String(Math.floor(Math.random() * 900 + 100));
    setForm((prev) => ({ ...prev, username: `${base || "pilot.user"}.${suffix}` }));
  }

  function onGeneratePassword() {
    setForm((prev) => ({ ...prev, password: randomPassword() }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setCreatedCredential(null);

    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create user");
      return;
    }

    setSuccess("User created successfully.");
    setCreatedCredential(data.credentials || null);
    setForm(initialForm);
    await fetchUsers();
  }

  async function updateStatus(id: string, status: UserRow["status"]) {
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await fetchUsers();
  }

  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="Admin" title="User management" description="Create users, assign plans, and control subscription status." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total users" value={stats.total} />
        <StatCard label="BizPilot users" value={stats.biz} />
        <StatCard label="FounderPilot users" value={stats.founder} />
        <StatCard label="Active users" value={stats.active} />
      </div>

      <Card title="Users table" description="Current users and quick status actions">
        {!loaded ? <LoadingState label="Loading users..." /> : null}
        {!hasUsers && loaded ? <EmptyState title="No users yet" message="Create your first user from the form below." /> : null}
        {hasUsers ? (
          <Table>
            <THead>
              <tr>
                <th className="px-3 py-2">User</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Subscription</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </THead>
            <TBody>
              {users.map((user) => (
                <tr key={user.id} className="text-slate-200">
                  <td className="px-3 py-3">
                    <p className="font-medium">{user.name}</p>
                    <p className="text-xs text-slate-400">{user.username} • {user.businessName}</p>
                  </td>
                  <td className="px-3 py-3">
                    <Badge tone={user.plan === "founderpilot" ? "gold" : "jade"}>{user.plan}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <Badge tone={user.status === "active" ? "jade" : "danger"}>{user.status}</Badge>
                  </td>
                  <td className="px-3 py-3 text-xs text-slate-300">{user.subscriptionStart} → {user.subscriptionEnd}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1">
                      <Button type="button" variant="ghost" onClick={() => updateStatus(user.id, "active")}>Active</Button>
                      <Button type="button" variant="ghost" onClick={() => updateStatus(user.id, "expired")}>Expired</Button>
                      <Button type="button" variant="ghost" onClick={() => updateStatus(user.id, "suspended")}>Suspend</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </TBody>
          </Table>
        ) : null}
      </Card>

      <Card title="Create user" description="Provision new BizPilot or FounderPilot account">
        <form className="grid gap-3 md:grid-cols-2" onSubmit={onSubmit}>
          <Input placeholder="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <Input placeholder="Business name" value={form.businessName} onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))} />
          <Input placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          <Input placeholder="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />

          <div className="flex gap-2">
            <Input className="w-full" placeholder="Username" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} />
            <Button type="button" variant="ghost" onClick={onGenerateUsername}>Generate</Button>
          </div>
          <div className="flex gap-2">
            <Input className="w-full" placeholder="Password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
            <Button type="button" variant="ghost" onClick={onGeneratePassword}>Generate</Button>
          </div>

          <Select value={form.plan} onChange={(e) => setForm((p) => ({ ...p, plan: e.target.value as NewUserForm["plan"] }))}>
            <option value="bizpilot">BizPilot</option>
            <option value="founderpilot">FounderPilot</option>
          </Select>
          <Select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as NewUserForm["status"] }))}>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="suspended">Suspended</option>
          </Select>

          <Input type="date" value={form.subscriptionStart} onChange={(e) => setForm((p) => ({ ...p, subscriptionStart: e.target.value }))} />
          <Input type="date" value={form.subscriptionEnd} onChange={(e) => setForm((p) => ({ ...p, subscriptionEnd: e.target.value }))} />

          <Textarea className="md:col-span-2" placeholder="Notes" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />

          <div className="md:col-span-2">
            <Button type="submit">Save User</Button>
          </div>
        </form>
        {error ? <div className="mt-3"><Alert tone="error">{error}</Alert></div> : null}
        {success ? <div className="mt-3"><Alert tone="success">{success}</Alert></div> : null}
        {createdCredential ? (
          <div className="mt-3 rounded-lg border border-emerald-300/20 bg-emerald-400/10 p-3 text-sm">
            <p>Generated login credentials:</p>
            <p>Username: <span className="font-semibold">{createdCredential.username}</span></p>
            <p>Password: <span className="font-semibold">{createdCredential.password}</span></p>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
