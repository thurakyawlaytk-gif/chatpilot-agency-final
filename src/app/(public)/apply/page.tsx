import { PageContainer, SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ApplyPage() {
  return (
    <PageContainer>
      <SectionHeader eyebrow="Apply" title="Request PilotHub access" description="Tell us about your business and ideal use case." />
      <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
        <Card title="Application form" description="This is a premium onboarding placeholder for v1.">
          <form className="grid gap-3 md:grid-cols-2">
            <div className="md:col-span-1">
              <label className="mb-1 block text-xs text-slate-400">Full name</label>
              <Input placeholder="Your full name" />
            </div>
            <div className="md:col-span-1">
              <label className="mb-1 block text-xs text-slate-400">Business name</label>
              <Input placeholder="Company or business name" />
            </div>
            <div className="md:col-span-1">
              <label className="mb-1 block text-xs text-slate-400">Email</label>
              <Input type="email" placeholder="you@company.com" />
            </div>
            <div className="md:col-span-1">
              <label className="mb-1 block text-xs text-slate-400">Phone</label>
              <Input placeholder="+95 ..." />
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs text-slate-400">Use case</label>
              <Textarea placeholder="What do you want PilotHub to help with?" />
            </div>
            <div className="md:col-span-2">
              <Button type="button">Submit Application</Button>
            </div>
          </form>
        </Card>
        <Card title="What happens next?" description="Fast and clear onboarding process">
          <ol className="space-y-2 text-sm text-slate-300">
            <li>1. ChatPilot team reviews your profile.</li>
            <li>2. Plan recommendation and access assignment.</li>
            <li>3. You receive secure login credentials.</li>
          </ol>
        </Card>
      </div>
    </PageContainer>
  );
}
