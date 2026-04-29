import { Card } from "@/components/ui/card";
import { getCurrentSession } from "@/lib/auth/request-session";

export default async function BizPilotPage() {
  const session = await getCurrentSession();
  return (
    <div className="space-y-4">
      <Card title="BizPilot Workspace" description="Execution guidance for Myanmar business operations.">
        <p className="text-sm text-slate-300">
          Welcome {session?.name || session?.username}. Plan: <span className="font-semibold text-emerald-300">BizPilot</span>
        </p>
        <textarea className="mt-3 min-h-28 w-full rounded-xl border border-emerald-200/15 bg-slate-900/50 p-3 text-sm" placeholder="Ask BizPilot about sales, hiring, operations, or pricing..." />
        <div className="mt-3 rounded-xl border border-emerald-200/10 bg-slate-900/40 p-3 text-sm text-slate-300">
          Conversation placeholder: AI response stream will appear here.
        </div>
      </Card>
      <Card title="FounderPilot (Locked Preview)" description="Upgrade to unlock founder strategy workflows.">
        <p className="text-sm text-slate-300">FounderPilot offers high-level strategic sessions and planning playbooks.</p>
        <button className="mt-3 rounded-lg bg-amber-400/85 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300">Upgrade to FounderPilot</button>
      </Card>
    </div>
  );
}
