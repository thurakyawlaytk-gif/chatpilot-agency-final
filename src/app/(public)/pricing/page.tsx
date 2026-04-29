import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-semibold">Pricing</h1>
      <div className="grid gap-5 md:grid-cols-2">
        <Card title="BizPilot Plan" description="For operators and growth teams.">
          <p className="text-sm text-slate-300">Includes BizPilot access only with monthly active usage limits.</p>
          <Button className="mt-4">Apply for BizPilot</Button>
        </Card>
        <Card title="FounderPilot Plan" description="For founders and executives.">
          <p className="text-sm text-slate-300">Includes FounderPilot and BizPilot with premium strategic guidance.</p>
          <Button variant="gold" className="mt-4">Apply for FounderPilot</Button>
        </Card>
      </div>
    </main>
  );
}
