import { ReactNode } from "react";

type BadgeProps = {
  children: ReactNode;
  tone?: "jade" | "gold" | "slate" | "danger";
};

export function Badge({ children, tone = "slate" }: BadgeProps) {
  const toneClass = {
    jade: "border-emerald-300/25 bg-emerald-400/10 text-emerald-200",
    gold: "border-amber-300/30 bg-amber-400/10 text-amber-200",
    slate: "border-slate-300/20 bg-slate-200/5 text-slate-200",
    danger: "border-rose-300/30 bg-rose-400/10 text-rose-200",
  }[tone];

  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${toneClass}`}>{children}</span>;
}
