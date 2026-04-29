"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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
      <Card title="Create User" description="Create BizPilot or FounderPilot user credentials manually.">
        <form className="grid gap-3 md:grid-cols-2" onSubmit={onSubmit}>
          <input className="rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <input className="rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Business name" value={form.businessName} onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))} />
          <input className="rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          <input className="rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />

          <div className="flex gap-2">
            <input className="w-full rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Username" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} />
            <Button type="button" variant="ghost" onClick={onGenerateUsername}>Generate</Button>
          </div>
          <div className="flex gap-2">
            <input className="w-full rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
            <Button type="button" variant="ghost" onClick={onGeneratePassword}>Generate</Button>
          </div>

          <select className="rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" value={form.plan} onChange={(e) => setForm((p) => ({ ...p, plan: e.target.value as NewUserForm["plan"] }))}>
            <option value="bizpilot">BizPilot</option>
            <option value="founderpilot">FounderPilot</option>
          </select>
          <select className="rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as NewUserForm["status"] }))}>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="suspended">Suspended</option>
          </select>

          <input type="date" className="rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" value={form.subscriptionStart} onChange={(e) => setForm((p) => ({ ...p, subscriptionStart: e.target.value }))} />
          <input type="date" className="rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" value={form.subscriptionEnd} onChange={(e) => setForm((p) => ({ ...p, subscriptionEnd: e.target.value }))} />

          <textarea className="md:col-span-2 rounded-lg border border-emerald-200/15 bg-slate-900/60 px-3 py-2 text-sm" placeholder="Notes" value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} />

          <div className="md:col-span-2">
            <Button type="submit">Save User</Button>
          </div>
        </form>
        {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}
        {success ? <p className="mt-3 text-sm text-emerald-300">{success}</p> : null}
        {createdCredential ? (
          <div className="mt-3 rounded-lg border border-emerald-300/20 bg-emerald-400/10 p-3 text-sm">
            <p>Generated login credentials:</p>
            <p>Username: <span className="font-semibold">{createdCredential.username}</span></p>
            <p>Password: <span className="font-semibold">{createdCredential.password}</span></p>
          </div>
        ) : null}
      </Card>

      <Card title="Users" description="Current mock users list for V1 admin management.">
        {!hasUsers ? <p className="text-sm text-slate-300">No users yet. Create first user above.</p> : null}
        <div className="space-y-2">
          {users.map((user) => (
            <div key={user.id} className="rounded-xl border border-emerald-200/15 bg-slate-900/40 p-3">
              <p className="text-sm font-semibold text-emerald-300">{user.name} ({user.username})</p>
              <p className="text-xs text-slate-300">{user.businessName} • {user.plan} • {user.status}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" variant="ghost" onClick={() => updateStatus(user.id, "active")}>Set Active</Button>
                <Button type="button" variant="ghost" onClick={() => updateStatus(user.id, "expired")}>Set Expired</Button>
                <Button type="button" variant="ghost" onClick={() => updateStatus(user.id, "suspended")}>Set Suspended</Button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
