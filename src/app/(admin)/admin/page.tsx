import Link from "next/link";
import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { getUserStats } from "@/db/repositories/users";
import { StatCard } from "@/components/ui/state";

export default async function AdminDashboardPage() {
  const stats = await getUserStats();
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
      <SectionHeader eyebrow="Admin" title="PilotHub Control Center" description="Platform-wide visibility across users, plans, and operations." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <StatCard key={item.label} label={item.label} value={item.value} />
        ))}
      </div>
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
