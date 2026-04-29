import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/layout/page";
import { Textarea } from "@/components/ui/input";
import { getCurrentSession } from "@/lib/auth/request-session";
import { BrandLogo } from "@/components/branding/brand-logo";

export default async function BizPilotPage() {
  const session = await getCurrentSession();
  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="BizPilot" title="Practical business execution workspace" description="Structured guidance for growth, operations, and team execution." />
      <Card title="BizPilot Workspace" description="Execution guidance for Myanmar business operations.">
        <BrandLogo size="sm" glow="bizpilot" className="mb-3" />
        <div className="mb-3 flex items-center gap-2">
          <Badge tone="jade">Plan: BizPilot</Badge>
        </div>
        <p className="text-sm text-slate-300">
          Welcome {session?.name || session?.username}. Plan: <span className="font-semibold text-emerald-300">BizPilot</span>
        </p>
        <Textarea className="mt-3" placeholder="Ask BizPilot about sales, hiring, operations, or pricing..." />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button">Ask BizPilot</Button>
          <Button type="button" variant="ghost">Use quick template</Button>
        </div>
        <div className="mt-3 rounded-xl border border-emerald-200/10 bg-slate-900/40 p-3 text-sm text-slate-300">
          Conversation placeholder: AI response stream will appear here.
        </div>
      </Card>
      <div className="grid gap-3 md:grid-cols-3">
        <Card title="Quick Action" description="Sales pipeline review" />
        <Card title="Quick Action" description="Cashflow planning check" />
        <Card title="Quick Action" description="Team task prioritization" />
      </div>
      <Card title="FounderPilot (Locked Preview)" description="Upgrade to unlock founder strategy workflows.">
        <p className="text-sm text-slate-300">FounderPilot offers high-level strategic sessions and planning playbooks.</p>
        <Button variant="gold" className="mt-3">Upgrade to FounderPilot</Button>
      </Card>
    </div>
  );
}
