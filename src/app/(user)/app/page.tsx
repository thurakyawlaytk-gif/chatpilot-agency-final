import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/state";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function AppDashboardPage() {
  const session = await getCurrentSession();
  return (
    <div className="space-y-4">
      <SectionHeader
        eyebrow="Home"
        title={`Welcome${session?.name ? `, ${session.name}` : ""}`}
        description="Quick access to chat, updates, and your account summary."
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Plan" value={session?.plan || "unknown"} />
        <StatCard label="Status" value={session?.status || "unknown"} />
        <StatCard label="Primary Model" value={session?.plan === "founderpilot" ? "FounderPilot" : "BizPilot"} />
        <StatCard label="Session" value="Secure" />
      </div>

      <Card title="Quick Chat" description="Jump into a focused conversation.">
        <div className="grid gap-2 sm:grid-cols-3">
          <Link href="/app/bizpilot"><Button className="w-full">Ask BizPilot</Button></Link>
          <Link href="/app/founderpilot"><Button variant="gold" className="w-full">Ask FounderPilot</Button></Link>
          <Link href="/app/profile"><Button variant="ghost" className="w-full">Open Profile</Button></Link>
        </div>
        <div className="mt-3 grid gap-2 text-sm text-slate-300 md:grid-cols-3">
          <p className="rounded-lg border border-slate-200/10 bg-slate-900/40 px-3 py-2">Quick action: နေ့စဉ်ငွေစာရင်း workflow စတင်ပါ</p>
          <p className="rounded-lg border border-slate-200/10 bg-slate-900/40 px-3 py-2">Quick action: ဝန်ထမ်းတာဝန် ခွဲဝေရေး checklist</p>
          <p className="rounded-lg border border-slate-200/10 bg-slate-900/40 px-3 py-2">Quick action: ၇ ရက် growth focus plan</p>
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card title="New Features / Updates" description="What is new in your workspace">
          <div className="space-y-2 text-sm text-slate-300">
            <p className="rounded-lg border border-emerald-300/20 bg-emerald-400/10 px-3 py-2">New: Messenger-style chat with quick prompt chips.</p>
            <p className="rounded-lg border border-slate-200/10 bg-slate-900/40 px-3 py-2">New: Faster mobile interactions and button response.</p>
            <p className="rounded-lg border border-slate-200/10 bg-slate-900/40 px-3 py-2">Benefit: Plan-based guidance tailored for BizPilot/FounderPilot.</p>
          </div>
        </Card>

        <Card title="Profile Summary" description="Your current access and next action">
          <div className="space-y-2 text-sm text-slate-300">
            <p>Current plan: <Badge tone={session?.plan === "founderpilot" ? "gold" : "jade"}>{session?.plan || "unknown"}</Badge></p>
            <p>Subscription status: <Badge tone={session?.status === "active" ? "jade" : "danger"}>{session?.status || "unknown"}</Badge></p>
            <p>Recommended chat: <span className="font-semibold text-slate-100">{session?.plan === "founderpilot" ? "FounderPilot strategy session" : "BizPilot practical coaching"}</span></p>
          </div>
          <Link href="/app/profile" className="mt-3 inline-block">
            <Button variant="ghost">Go to profile settings</Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
