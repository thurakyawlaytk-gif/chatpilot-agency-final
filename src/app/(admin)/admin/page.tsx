import { Card } from "@/components/ui/card";

export default function AdminDashboardPage() {
  return (
    <Card title="Admin Dashboard" description="Control center for users, plans, subscriptions, and AI operations.">
      <p className="text-sm text-slate-300">Admins can create users, assign plans, and enforce access rules.</p>
    </Card>
  );
}
