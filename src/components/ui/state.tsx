import { ReactNode } from "react";
import { Card } from "./card";

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <Card title={title} description={message} className="text-center">
      <p className="text-sm text-slate-400">No data available yet.</p>
    </Card>
  );
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="glass-card flex items-center gap-3 p-4 text-sm text-slate-300">
      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-300" />
      {label}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="glass-card p-4 transition hover:border-emerald-200/25 hover:shadow-[0_8px_30px_rgba(12,33,38,0.4)]">
      <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-emerald-300">{value}</p>
      {hint ? <p className="mt-1 text-xs text-slate-400">{hint}</p> : null}
    </div>
  );
}
