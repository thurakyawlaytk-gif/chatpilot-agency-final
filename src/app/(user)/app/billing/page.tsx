import { Card } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function BillingPage() {
  const session = await getCurrentSession();
  return (
    <Card title="Billing" description="Billing area placeholder, no payment gateway yet.">
      <p className="text-sm text-slate-300">Current plan: {session?.plan}</p>
      <p className="text-sm text-slate-300">Subscription status: {session?.status}</p>
      <p className="mt-2 text-sm text-slate-400">Payment integration will be added in next phase.</p>
    </Card>
  );
}
