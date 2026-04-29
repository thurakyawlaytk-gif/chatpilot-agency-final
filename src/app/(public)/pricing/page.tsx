import Link from "next/link";
import { PageContainer, SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function PricingPage() {
  return (
    <PageContainer>
      <SectionHeader
        eyebrow="Pricing"
        title="Premium plans for execution and strategy"
        description="Simple two-tier model with clear access control."
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="BizPilot" description="Operational AI for business operators." className="border-emerald-300/25">
          <Badge tone="jade">MMK 299,000 / month</Badge>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            <li>BizPilot workspace access</li>
            <li>Execution and growth prompts</li>
            <li>Admin-managed subscription lifecycle</li>
          </ul>
          <Link href="/apply"><Button className="mt-4 w-full">Apply for BizPilot</Button></Link>
        </Card>
        <Card title="FounderPilot" description="Executive AI for founders and strategic decisions." className="border-amber-300/35">
          <Badge tone="gold">MMK 899,000 / month</Badge>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            <li>FounderPilot + BizPilot access</li>
            <li>Premium strategy session framework</li>
            <li>7-day / 30-day / 90-day planning support</li>
          </ul>
          <Link href="/apply"><Button variant="gold" className="mt-4 w-full">Apply for FounderPilot</Button></Link>
        </Card>
      </div>
      <Card title="Comparison" description="Choose by decision depth">
        <div className="grid gap-3 md:grid-cols-3 text-sm text-slate-300">
          <p><span className="text-emerald-300 font-semibold">BizPilot:</span> Practical operations, execution rhythm, fast answers.</p>
          <p><span className="text-amber-200 font-semibold">FounderPilot:</span> Strategic framing, leadership decisions, premium planning.</p>
          <p><span className="text-slate-200 font-semibold">Both:</span> Secure sessions, plan-based access, premium dashboard UX.</p>
        </div>
      </Card>
    </PageContainer>
  );
}
