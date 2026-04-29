import Link from "next/link";
import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/state";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function AppDashboardPage() {
  const session = await getCurrentSession();
  return (
    <div className="space-y-4">
      <SectionHeader
        eyebrow="Dashboard"
        title={`Welcome${session?.name ? `, ${session.name}` : ""}`}
        description="Premium workspace for guided business execution."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Plan" value={session?.plan || "unknown"} />
        <StatCard label="Status" value={session?.status || "unknown"} />
        <StatCard label="Primary Model" value={session?.plan === "founderpilot" ? "FounderPilot" : "BizPilot"} />
        <StatCard label="Session" value="Secure" />
      </div>
      <Card title="Quick Start" description="Jump into your AI workflow">
        <div className="flex flex-wrap gap-2">
          <Link href="/app/bizpilot" className="rounded-lg border border-emerald-200/20 px-3 py-2 text-sm hover:bg-emerald-400/10">Open BizPilot</Link>
          <Link href="/app/founderpilot" className="rounded-lg border border-amber-200/20 px-3 py-2 text-sm hover:bg-amber-300/10">Open FounderPilot</Link>
          <Link href="/app/profile" className="rounded-lg border border-slate-200/20 px-3 py-2 text-sm hover:bg-slate-300/10">View Profile</Link>
        </div>
      </Card>
    </div>
  );
}
