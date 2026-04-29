import { ReactNode } from "react";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="premium-scroll overflow-x-auto rounded-xl border border-emerald-200/15 bg-slate-950/30">
      <table className="min-w-full text-sm">{children}</table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="bg-slate-900/80 text-left text-xs uppercase tracking-wide text-slate-400">{children}</thead>;
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-emerald-200/10">{children}</tbody>;
}
