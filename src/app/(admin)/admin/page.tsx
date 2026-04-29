import Link from "next/link";
import { Card } from "@/components/ui/card";
import { getUserStats } from "@/lib/users/mock-store";

export default function AdminDashboardPage() {
  const stats = getUserStats();
  const items = [
    { label: "Total Users", value: stats.total },
    { label: "BizPilot Users", value: stats.bizpilot },
    { label: "FounderPilot Users", value: stats.founderpilot },
    { label: "Active Users", value: stats.active },
    { label: "Expired Users", value: stats.expired },
    { label: "Pending Payment", value: "0 (placeholder)" },
  ];

  return (
    <div className="space-y-4">
      <Card title="Admin Dashboard" description="Control center for users, plans, subscriptions, and AI operations.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.label} className="rounded-xl border border-emerald-200/15 bg-slate-900/40 p-3">
              <p className="text-xs uppercase tracking-wide text-slate-400">{item.label}</p>
              <p className="mt-1 text-2xl font-semibold text-emerald-300">{item.value}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Quick Links" description="Fast admin actions">
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/users" className="rounded-lg border border-emerald-200/20 px-3 py-2 text-sm hover:bg-emerald-500/10">Manage Users</Link>
          <Link href="/admin/prompts" className="rounded-lg border border-emerald-200/20 px-3 py-2 text-sm hover:bg-emerald-500/10">Prompts</Link>
          <Link href="/admin/api-keys" className="rounded-lg border border-emerald-200/20 px-3 py-2 text-sm hover:bg-emerald-500/10">API Keys</Link>
        </div>
      </Card>
    </div>
  );
}
