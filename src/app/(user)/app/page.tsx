import { Card } from "@/components/ui/card";

export default function AppDashboardPage() {
  return (
    <div className="space-y-4">
      <Card title="Welcome to PilotHub" description="Your premium AI dashboard is ready.">
        <p className="text-sm text-slate-300">Monitor access status, usage, and your available AI model entitlements.</p>
      </Card>
    </div>
  );
}
