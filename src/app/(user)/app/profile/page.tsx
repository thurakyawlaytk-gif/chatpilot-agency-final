import { SectionHeader } from "@/components/layout/page";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function ProfilePage() {
  const session = await getCurrentSession();
  return (
    <div className="space-y-4">
      <SectionHeader eyebrow="Account" title="Profile" description="Secure account summary for your PilotHub session." />
      <Card title={session?.name || "User"} description="Identity and access">
        <div className="space-y-2 text-sm text-slate-300">
          <p>Username: {session?.username}</p>
          <p>Plan: <Badge tone={session?.plan === "founderpilot" ? "gold" : "jade"}>{session?.plan}</Badge></p>
          <p>Status: <Badge tone={session?.status === "active" ? "jade" : "danger"}>{session?.status}</Badge></p>
        </div>
      </Card>
    </div>
  );
}
