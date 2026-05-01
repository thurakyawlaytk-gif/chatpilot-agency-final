import Link from "next/link";
import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/request-session";
import { BrandLogo } from "@/components/branding/brand-logo";
import { PilotChatPanel } from "@/components/ai/pilot-chat-panel";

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
        <PilotChatPanel
          modelSlug="founderpilot"
          assistantName="FounderPilot"
          endpoint="/api/ai/founderpilot"
          placeholder="Strategy, profit, team system, scale plan စတာတွေကို တိုက်ရိုက်မေးလို့ရပါတယ်..."
          submitLabel="ပို့မယ်"
          loadingLabel="FounderPilot ချိန်ဆသုံးသပ်နေပါတယ်..."
          quickPrompts={[
            "အမြတ်မကျန်တဲ့ပြဿနာ",
            "လုပ်ငန်းကို upscale ဘယ်လိုလုပ်မလဲ",
            "system တည်ဆောက်ချင်တယ်",
          ]}
        />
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
