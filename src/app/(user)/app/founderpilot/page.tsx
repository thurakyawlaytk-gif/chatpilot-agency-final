import Link from "next/link";
import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/request-session";
import { BrandLogo } from "@/components/branding/brand-logo";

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
        <Link href="/app/billing" className="mt-3 inline-block"><Button variant="gold">Upgrade to FounderPilot</Button></Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="FounderPilot" title="Executive strategy cockpit" description="Premium decision support for founder-level planning." />
      <Card title="FounderPilot Workspace" description="Premium founder strategy cockpit." className="border-amber-300/35">
        <BrandLogo size="sm" glow="founderpilot" className="mb-3" />
        <div className="mb-2">
          <Badge tone="gold">FounderPilot Premium</Badge>
        </div>
        <p className="text-sm text-amber-200/90">Welcome {session?.name || session?.username}. Plan: FounderPilot</p>
        <Textarea className="mt-3 border-amber-300/25 focus:border-amber-300/45 focus:ring-amber-300/20" placeholder="Ask FounderPilot about strategy, cash runway, org design, and long-term positioning..." />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="gold" type="button">Run strategy session</Button>
          <Button variant="ghost" type="button">Open decision template</Button>
        </div>
        <div className="mt-3 rounded-xl border border-amber-300/20 bg-amber-400/10 p-3 text-sm text-amber-100">
          Strategy session placeholder: Premium answer stream appears here.
        </div>
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        <Card title="7-Day Plan" description="Quick founder priorities." className="border-amber-300/25" />
        <Card title="30-Day Plan" description="Tactical growth sprints." className="border-amber-300/25" />
        <Card title="90-Day Plan" description="Strategic transformation roadmap." className="border-amber-300/25" />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Card title="Decision Support" description="Evaluate trade-offs with strategic confidence." className="border-amber-300/25" />
        <Card title="Executive Insights" description="Track priorities, risk signals, and opportunities." className="border-amber-300/25" />
      </div>
    </div>
  );
}
