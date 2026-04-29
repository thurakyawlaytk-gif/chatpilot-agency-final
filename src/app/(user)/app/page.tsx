import { Card } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function AppDashboardPage() {
  const session = await getCurrentSession();
  return (
    <div className="space-y-4">
      <Card title={`Welcome${session?.name ? `, ${session.name}` : ""}`} description="Your premium AI dashboard is ready.">
        <p className="text-sm text-slate-300">
          Current plan: <span className="font-semibold text-emerald-300">{session?.plan || "unknown"}</span>
        </p>
      </Card>
    </div>
  );
}
