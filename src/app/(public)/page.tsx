import Link from "next/link";
import { PageContainer, SectionHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/ui/state";
import { BrandLogo } from "@/components/branding/brand-logo";

export default function LandingPage() {
  return (
    <main>
      <PageContainer>
        <section className="subtle-grid glass-card overflow-hidden p-8 md:p-10">
          <div className="reveal-up mb-4">
            <BrandLogo size="lg" glow="bizpilot" />
          </div>
          <Badge tone="jade">Myanmar Business AI Guide Platform</Badge>
          <h1 className="heading-xl mt-4 max-w-3xl">
            PilotHub by ChatPilot for founders and business operators.
          </h1>
          <p className="mt-4 max-w-2xl text-slate-300">
            BizPilot powers practical execution. FounderPilot delivers strategic decision support for CEOs and executive teams.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 reveal-up">
            <Link href="/pricing"><Button>Explore Plans</Button></Link>
            <Link href="/apply"><Button variant="ghost">Apply for Access</Button></Link>
          </div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <Card title="BizPilot" description="Structured operations guidance with jade/mint productivity focus.">
            <ul className="space-y-1 text-sm text-slate-300">
              <li>Execution checkpoints</li>
              <li>Growth and sales workflows</li>
              <li>Operator-level AI assistance</li>
            </ul>
          </Card>
          <Card title="FounderPilot" description="Executive strategy layer with premium jade + gold tone.">
            <ul className="space-y-1 text-sm text-slate-300">
              <li>High-level strategic planning</li>
              <li>Decision support for founders</li>
              <li>7/30/90-day roadmap framing</li>
            </ul>
          </Card>
        </section>

        <section className="mt-10">
          <SectionHeader eyebrow="Why PilotHub" title="Built for high-trust execution and strategy." />
          <div className="grid gap-3 md:grid-cols-3">
            <StatCard label="Security" value="Role-based access" hint="Session-protected routes and APIs" />
            <StatCard label="Clarity" value="Two-model workflow" hint="BizPilot + FounderPilot" />
            <StatCard label="Control" value="Admin managed" hint="Plan assignment and lifecycle control" />
          </div>
        </section>

        <section className="mt-10 grid gap-4 md:grid-cols-3">
          <Card title="How it works" description="1) Apply and get approved. 2) Login with assigned plan. 3) Run focused AI sessions." />
          <Card title="For whom" description="Myanmar founders, CEOs, operators, and growth teams that need reliable AI guidance." />
          <Card title="Ready to start?" description="Deploy execution clarity now, unlock founder strategy anytime.">
            <Link href="/apply"><Button className="mt-2">Start Application</Button></Link>
          </Card>
        </section>
      </PageContainer>
      <footer className="mt-10 border-t border-emerald-200/10 py-8 text-center text-sm text-slate-400">
        PilotHub by ChatPilot • Founder & CEO CKO
      </footer>
    </main>
  );
}
