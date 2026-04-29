import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function BillingPage() {
  const session = await getCurrentSession();
  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="Billing" title="Subscription and billing" description="Payment gateway integration is planned for next phase." />
      <Card title="Current Subscription" description="Plan and lifecycle status">
        <p className="text-sm text-slate-300">Current plan: <Badge tone={session?.plan === "founderpilot" ? "gold" : "jade"}>{session?.plan}</Badge></p>
        <p className="mt-2 text-sm text-slate-300">Subscription status: <Badge tone={session?.status === "active" ? "jade" : "danger"}>{session?.status}</Badge></p>
      </Card>
    </div>
  );
}
