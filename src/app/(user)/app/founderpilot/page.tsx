import Link from "next/link";
import { Card } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function FounderPilotPage() {
  const session = await getCurrentSession();
  const isBizOnly = session?.plan === "bizpilot";

  if (isBizOnly) {
    return (
      <Card title="FounderPilot Upgrade Required" description="Your current plan is BizPilot.">
        <p className="text-sm text-slate-300">
          FounderPilot includes strategic CEO-level guidance, long-horizon planning, and gold-tier playbooks.
        </p>
        <div className="mt-3 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-200">
          Preview: 7-day focus sprint, 30-day growth plan, 90-day transformation roadmap.
        </div>
        <Link href="/app/billing" className="mt-3 inline-block rounded-lg bg-amber-400/90 px-4 py-2 text-sm font-semibold text-slate-950">
          Upgrade to FounderPilot
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card title="FounderPilot Workspace" description="Premium founder strategy cockpit." className="border-amber-300/35">
        <p className="text-sm text-amber-200/90">
          Welcome {session?.name || session?.username}. Plan: FounderPilot
        </p>
        <textarea className="mt-3 min-h-28 w-full rounded-xl border border-amber-300/25 bg-slate-900/50 p-3 text-sm" placeholder="Ask FounderPilot about strategy, cash runway, org design, and long-term positioning..." />
        <div className="mt-3 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">
          Strategy session placeholder: Premium answer stream appears here.
        </div>
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        <Card title="7-Day Plan" description="Quick founder priorities." className="border-amber-300/25" />
        <Card title="30-Day Plan" description="Tactical growth sprints." className="border-amber-300/25" />
        <Card title="90-Day Plan" description="Strategic transformation roadmap." className="border-amber-300/25" />
      </div>
    </div>
  );
}
