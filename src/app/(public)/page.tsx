import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <section className="grid gap-5 md:grid-cols-2">
        <Card title="PilotHub by ChatPilot" description="Premium Myanmar Business AI Guide platform for founders and operators.">
          <p className="text-sm text-slate-300">Use BizPilot for execution clarity and FounderPilot for strategic founder decisions.</p>
          <div className="mt-4 flex gap-2">
            <Link href="/pricing"><Button>View Pricing</Button></Link>
            <Link href="/apply"><Button variant="ghost">Apply Access</Button></Link>
          </div>
        </Card>
        <Card title="Luxury AI Workspace" description="Dark premium dashboard with mint glow and glassmorphism.">
          <ul className="space-y-2 text-sm text-slate-300">
            <li>- Secure login and plan-based access control</li>
            <li>- AI model access by subscription entitlement</li>
            <li>- Admin controls for users, plans, and prompts</li>
          </ul>
        </Card>
      </section>
    </main>
  );
}
