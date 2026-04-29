import { ReactNode } from "react";

type AlertProps = {
  children: ReactNode;
  tone?: "success" | "error" | "info";
};

export function Alert({ children, tone = "info" }: AlertProps) {
  const toneClass = {
    success: "border-emerald-300/25 bg-emerald-400/10 text-emerald-200",
    error: "border-rose-300/30 bg-rose-400/10 text-rose-200",
    info: "border-sky-300/25 bg-sky-400/10 text-sky-200",
  }[tone];
  return <div className={`rounded-xl border px-3 py-2 text-sm ${toneClass}`}>{children}</div>;
}
