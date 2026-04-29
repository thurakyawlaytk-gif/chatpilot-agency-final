import { Card } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function ProfilePage() {
  const session = await getCurrentSession();
  return (
    <Card title="Profile" description="Account summary">
      <p className="text-sm text-slate-300">Username: {session?.username}</p>
      <p className="text-sm text-slate-300">Plan: {session?.plan}</p>
      <p className="text-sm text-slate-300">Status: {session?.status}</p>
    </Card>
  );
}
